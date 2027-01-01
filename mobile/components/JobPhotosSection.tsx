import { useCallback, useEffect, useRef, useState } from 'react';
import { healThumb } from '@/lib/photoThumbs';
import { ViewerPhoto } from '@/components/ViewerPhoto';
import { ZoomableView } from '@/components/ZoomableView';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { thumbUrl, withThumbPaths } from '@amixos/shared/lib/photoThumbs';
import { SkeletonImage } from '@/components/SkeletonImage';
import {
  View,
  Text,
  Pressable,
  Image,
  Alert,
  ActivityIndicator,
  Modal as RNModal,
  useWindowDimensions,
  FlatList,
  type NativeSyntheticEvent,
  type NativeScrollEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Camera, ImagePlus, ClipboardPaste, X, Trash2, RotateCw, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { hasClipboardImage, readClipboardImageToFile } from '@/lib/clipboardPhoto';
import { useLang } from '@/lib/i18n/LangProvider';
import { useThemeColors } from '@/lib/ThemeProvider';
import { createSupabaseClient } from '@/lib/supabase';
import { useApp } from '@/lib/AppContext';
import {
  JOB_PHOTOS_BUCKET,
  MAX_PHOTOS_PER_JOB,
  jobPhotoPath,
  jobPhotoFilename,
  nextRotation,
  type JobPhoto,
} from '@amixos/shared/lib/jobPhotos';
import { useSignedUrls } from '@amixos/shared/lib/storageUrls';
import { queuedUpload } from '@/lib/offline/mutate';
import { useOutboxStore } from '@/lib/offline/outbox';
import { isOnlineNow } from '@/lib/offline/network';
import { newUuid } from '@/lib/offline/ids';
import { gridColumns } from '@/lib/gridColumns';
import { useSheetSides } from '@amixos/shared/ui/useSheetSides';

interface Props {
  jobId: string;
  businessId: string;
  /** Office+ writers can add/remove; viewers see a read-only gallery. */
  canWrite: boolean;
}

const GAP = 8;
/** Photo-grid columns on a phone; wider screens add more (gridColumns). */
const COLS = 3;

export function JobPhotosSection({ jobId, businessId, canWrite }: Props) {
  const sheetSides = useSheetSides();
  const supabase = createSupabaseClient();
  const { user } = useApp();
  const { t: full } = useLang();
  const c = useThemeColors();
  const t = full.dashboard.jobs.detail.photos;
  const tc = full.common;
  const insets = useSafeAreaInsets();

  const [photos, setPhotos] = useState<JobPhoto[]>([]);
  // Photos captured offline live in the outbox until they upload — render them
  // as pending tiles (from their durable local file) so they show immediately.
  const pending = useOutboxStore(s =>
    s.ops.filter(o => o.op === 'upload' && o.table === 'job_photos' && (o.payload as { job_id?: string }).job_id === jobId),
  );
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  // Probed when the chooser opens — the Paste row only appears when the
  // clipboard actually holds an image, so it never sits there dead.
  const [canPaste, setCanPaste] = useState(false);
  const openPicker = () => {
    setCanPaste(false);
    setPickerOpen(true);
    void hasClipboardImage().then(setCanPaste);
  };
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  // Swiping between photos is off while zoomed (one-finger drag pans instead).
  const [zoomed, setZoomed] = useState(false);
  useEffect(() => setZoomed(false), [viewerIndex]); // new page / closed = not zoomed
  const viewerListRef = useRef<FlatList<JobPhoto>>(null);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from('job_photos')
      .select('*')
      .eq('job_id', jobId)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true });
    setPhotos((data as JobPhoto[] | null) ?? []);
  }, [jobId]);

  useEffect(() => {
    void load();
  }, [load]);

  /** Guard shared by every add path — returns false when the job is full. */
  const roomForAnother = () => {
    if (photos.length + pending.length >= MAX_PHOTOS_PER_JOB) {
      setError(t.limitHit.replace('{{max}}', String(MAX_PHOTOS_PER_JOB)));
      return false;
    }
    return true;
  };

  /** Paste an image copied from Messages/WhatsApp/etc. — no save-to-gallery
   *  round trip. The clipboard image is written to a durable file, then goes
   *  through the SAME upload path as a picked photo (offline outbox included). */
  const pasteAndUpload = async () => {
    setPickerOpen(false);
    if (!roomForAnother()) return;
    setUploading(true);
    setError('');
    const uri = await readClipboardImageToFile();
    if (!uri) {
      setUploading(false);
      setError(t.pasteEmpty);
      return;
    }
    await uploadPhoto(uri, true);
  };

  const pickAndUpload = async (source: 'camera' | 'library') => {
    setPickerOpen(false);
    if (!roomForAnother()) return;
    const perm =
      source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;

    // Compress at the picker (quality 0.6). The upload path (lib/photoThumbs)
    // then downscales to 1600px and writes the grid thumbnail — on builds
    // without expo-image-manipulator it uploads this file as-is.
    const result =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync({ quality: 0.6 })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            quality: 0.6,
          });
    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];

    setUploading(true);
    setError('');
    await uploadPhoto(asset.uri);
  };

  /** Upload one local image uri + insert its job_photos row. Shared by the
   *  camera, library and paste paths. Caller has already set `uploading`.
   *  `durable` = the uri already lives in documentDirectory (paste writes it
   *  there), so the offline copy step can be skipped. */
  const uploadPhoto = async (sourceUri: string, durable = false) => {
    try {
      const path = jobPhotoPath(businessId, jobId, jobPhotoFilename('jpg'));
      // Offline: copy the image into the document dir so the queued upload
      // survives an app restart (the picker's temp uri can be cleared).
      let uploadUri = sourceUri;
      if (!durable && !isOnlineNow()) {
        try {
          const FileSystem = require('expo-file-system/legacy');
          const durableUri = `${FileSystem.documentDirectory}offline_photo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.jpg`;
          await FileSystem.copyAsync({ from: sourceUri, to: durableUri });
          uploadUri = durableUri;
        } catch {
          /* expo-file-system not present yet — fall back to the temp uri */
        }
      }
      const { queued } = await queuedUpload({
        table: 'job_photos',
        payload: {
          // Client id → an offline retry collides instead of inserting a 2nd
          // job_photos row for the same upload.
          id: newUuid(),
          business_id: businessId,
          job_id: jobId,
          storage_path: path,
          sort_order: photos.length + pending.length,
          created_by: user?.id ?? null,
        },
        businessId,
        label: t.addBtn,
        localUri: uploadUri,
        bucket: JOB_PHOTOS_BUCKET,
        storagePath: path,
        contentType: 'image/jpeg',
      });
      // Online write lands immediately → refresh. Offline → the pending tile
      // (from the outbox) shows it until it syncs.
      if (!queued) await load();
    } catch (err) {
      // Include the server's reason — "can't upload" alone made an RLS denial
      // indistinguishable from a network blip while debugging field roles.
      const detail = (err as { message?: string })?.message;
      setError(detail ? `${t.uploadError} (${detail})` : t.uploadError);
    }
    setUploading(false);
  };

  const removePhoto = (photo: JobPhoto) => {
    Alert.alert('', t.deleteConfirm, [
      { text: tc.buttons.cancel, style: 'cancel' },
      {
        text: tc.buttons.delete,
        style: 'destructive',
        onPress: async () => {
          // Deleting the row fires the AFTER DELETE trigger (057, hardened in
          // 073) which removes the storage object. Surface failures instead of
          // swallowing them — a silent error here looked like "delete does
          // nothing" because load() just re-showed the still-present row.
          // .select() so we can tell a real delete (returns the row) from an
          // RLS no-op (returns [] with no error) — both used to look like
          // success and just re-show the photo on reload.
          const { data: deleted, error: delErr } = await supabase
            .from('job_photos').delete().eq('id', photo.id).select('id');
          if (delErr || !deleted?.length) {
            setError(t.deleteError);
            return;
          }
          setError('');
          setViewerIndex(null);
          await load();
        },
      },
    ]);
  };

  // Follows rotation / Split View; more columns on iPad (gridColumns).
  const { width: screenW, height: screenH } = useWindowDimensions();
  // Grid sizes from its OWN measured width: in the split view the job detail
  // is a pane, not the whole window (window width made tiles overflow).
  const [gridW, setGridW] = useState(0);
  const cols = gridColumns(gridW > 0 ? gridW + 40 : screenW, COLS);

  const rotateCurrent = async () => {
    if (viewerIndex === null) return;
    const photo = photos[viewerIndex];
    if (!photo) return;
    const rotation = nextRotation(photo.rotation ?? 0);
    // Optimistic local update so the rotation feels instant, then persist.
    setPhotos(prev => prev.map(p => (p.id === photo.id ? { ...p, rotation } : p)));
    await supabase.from('job_photos').update({ rotation }).eq('id', photo.id);
  };

  const goTo = (delta: number) => {
    if (viewerIndex === null) return;
    const next = Math.min(Math.max(viewerIndex + delta, 0), photos.length - 1);
    if (next === viewerIndex) return;
    setViewerIndex(next);
    viewerListRef.current?.scrollToIndex({ index: next, animated: true });
  };

  // Swipe sync — round the paged offset to the nearest page index.
  //
  // `prev === null` must win: closing the viewer tears down this FlatList,
  // which emits one final scroll event. Without the null guard that wrote a
  // real index straight back and the viewer reopened the instant you closed
  // it — an inescapable loop, since the X does nothing but set null.
  const onViewerScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / pageW);
    setViewerIndex(prev => (prev === null || prev === idx ? prev : idx));
  };

  // Section sits inside the detail ScrollView's px-5 (20px) padding.
  const tileSize = Math.floor(((gridW > 0 ? gridW : screenW - 40) - GAP * (cols - 1)) / cols);
  const atLimit = photos.length + pending.length >= MAX_PHOTOS_PER_JOB;

  const viewerPhoto = viewerIndex !== null ? photos[viewerIndex] : null;
  // Photos live in a private bucket — resolve short-lived signed URLs.
  const photoUrls = useSignedUrls(supabase, withThumbPaths(photos.map((p) => p.storage_path)));
  // Available height for the image area (screen minus header/footer/safe-areas).
  const availH = screenH - insets.top - insets.bottom - 120;
  // Viewer pages stop at the side safe areas (iPhone Duo's side strip).
  const pageW = screenW - insets.left - insets.right;

  // One swipeable page per photo, each with rotation-aware sizing: when
  // rotated 90/270 the on-screen footprint is the box's swapped dimensions,
  // so size the box swapped to keep the rotated image inside the viewport.
  const renderViewerPage = ({ item, index }: { item: JobPhoto; index: number }) => {
    const r = (item.rotation ?? 0) % 360;
    const swap = r === 90 || r === 270;
    return (
      <ZoomableView width={pageW} height={availH} active={index === viewerIndex} onZoomChange={setZoomed}>
        <ViewerPhoto
          uri={photoUrls[item.storage_path]}
          thumbUri={thumbUrl(photoUrls, item.storage_path)}
          style={{
            width: swap ? availH : pageW,
            height: swap ? pageW : availH,
            transform: [{ rotate: `${r}deg` }],
          }}
        />
      </ZoomableView>
    );
  };

  return (
    <View className="gap-3">
      <View className="flex-row items-center justify-between">
        <Text className="text-sm font-bold text-ink">{t.heading}</Text>
        <Text className="text-xs text-faint">
          {t.countLabel.replace('{{count}}', String(photos.length)).replace('{{max}}', String(MAX_PHOTOS_PER_JOB))}
        </Text>
      </View>

      {error ? (
        <View className="px-4 py-3 rounded-xl bg-red-500/10 border border-red-100">
          <Text className="text-sm text-red-600">{error}</Text>
        </View>
      ) : null}

      {photos.length === 0 && pending.length === 0 && !canWrite ? (
        <View className="py-8 items-center">
          <ImagePlus size={28} color={c.faint} />
          <Text className="text-sm text-faint mt-2">{t.empty}</Text>
        </View>
      ) : (
        <View className="flex-row flex-wrap" style={{ gap: GAP }} onLayout={e => setGridW(Math.floor(e.nativeEvent.layout.width))}>
          {photos.map((p, i) => (
            <Pressable
              key={p.id}
              onPress={() => setViewerIndex(i)}
              style={{ width: tileSize, height: tileSize }}
              className="rounded-xl overflow-hidden bg-border-soft"
            >
              <SkeletonImage
                source={{ uri: thumbUrl(photoUrls, p.storage_path) }}
                fallbackUri={photoUrls[p.storage_path]}
                onFallback={() => healThumb(supabase, JOB_PHOTOS_BUCKET, p.storage_path, photoUrls[p.storage_path])}
                style={{ width: tileSize, height: tileSize, transform: [{ rotate: `${p.rotation ?? 0}deg` }] }}
                resizeMode="cover"
              />
            </Pressable>
          ))}

          {/* Pending (queued offline) photos — shown from their local file with
              a spinner overlay until they upload. */}
          {pending.map(op => (
            <View
              key={op.id}
              style={{ width: tileSize, height: tileSize }}
              className="rounded-xl overflow-hidden bg-border-soft"
            >
              <Image source={{ uri: op.localUri }} style={{ width: tileSize, height: tileSize }} resizeMode="cover" />
              <View className="absolute inset-0 items-center justify-center bg-black/30">
                <ActivityIndicator color="#FFFFFF" />
              </View>
            </View>
          ))}

          {canWrite && !atLimit ? (
            <Pressable
              onPress={openPicker}
              disabled={uploading}
              style={{ width: tileSize, height: tileSize }}
              className="rounded-xl border-2 border-dashed border-border items-center justify-center active:bg-surface"
            >
              {uploading ? (
                <>
                  <ActivityIndicator color={c.primary} />
                  <Text className="text-[11px] text-faint mt-1.5">{t.uploading}</Text>
                </>
              ) : (
                <>
                  <ImagePlus size={22} color={c.faint} />
                  <Text className="text-[11px] text-muted mt-1.5 font-medium">{t.addBtn}</Text>
                </>
              )}
            </Pressable>
          ) : null}
        </View>
      )}

      {/* Camera / library chooser */}
      <RNModal visible={pickerOpen} transparent animationType="fade" onRequestClose={() => setPickerOpen(false)}>
        {/* Backdrop is an absolute FIRST child and the card a plain sibling,
            per the sheet contract in CLAUDE.md: nesting the card inside the
            backdrop Pressable stops its ScrollView receiving drags. */}
        <View className="flex-1 justify-end">
          <Pressable
            onPress={() => setPickerOpen(false)}
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.4)' }}
          />
          <View className="bg-card rounded-t-3xl px-4 pb-8 pt-4" style={sheetSides}>
            <View className="items-center mb-3">
              <View className="w-10 h-1 bg-border rounded-full" />
            </View>
            <View className="bg-surface rounded-2xl overflow-hidden">
              <Pressable
                onPress={() => pickAndUpload('camera')}
                className="flex-row items-center gap-4 px-5 py-5 active:bg-border-soft border-b border-border-soft"
              >
                <Camera size={24} color={c.primary} />
                <Text className="text-lg font-semibold text-ink">{t.takePhoto}</Text>
              </Pressable>
              <Pressable
                onPress={() => pickAndUpload('library')}
                className={`flex-row items-center gap-4 px-5 py-5 active:bg-border-soft${canPaste ? ' border-b border-border-soft' : ''}`}
              >
                <ImagePlus size={24} color={c.primary} />
                <Text className="text-lg font-semibold text-ink">{t.chooseFromLibrary}</Text>
              </Pressable>
              {canPaste ? (
                <Pressable
                  onPress={pasteAndUpload}
                  className="flex-row items-center gap-4 px-5 py-5 active:bg-border-soft"
                >
                  <ClipboardPaste size={24} color={c.primary} />
                  <Text className="text-lg font-semibold text-ink">{t.pastePhoto}</Text>
                </Pressable>
              ) : null}
            </View>
            <Pressable
              onPress={() => setPickerOpen(false)}
              className="mt-3 items-center py-4 rounded-2xl bg-border-soft active:bg-border"
            >
              <Text className="text-lg font-semibold text-ink">{tc.buttons.cancel}</Text>
            </Pressable>
          </View>
        </View>
      </RNModal>

      {/* Fullscreen viewer */}
      <RNModal
        visible={viewerPhoto !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setViewerIndex(null)}
      >
        {/* Gesture handlers inside an RN Modal need their own root view. */}
        <GestureHandlerRootView style={{ flex: 1, backgroundColor: '#000', paddingLeft: insets.left, paddingRight: insets.right }}>
          {/* Header */}
          <View
            style={{
              paddingTop: insets.top + 8,
              paddingHorizontal: 16,
              paddingBottom: 8,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <Pressable onPress={() => setViewerIndex(null)} hitSlop={10} accessibilityLabel={t.viewerClose}>
              <X size={26} color="#FFFFFF" />
            </Pressable>
            <Text className="text-sm font-medium text-white/80">
              {viewerIndex !== null ? `${viewerIndex + 1} / ${photos.length}` : ''}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
              {canWrite ? (
                <Pressable onPress={rotateCurrent} hitSlop={10} accessibilityLabel="Rotate">
                  <RotateCw size={22} color="#FFFFFF" />
                </Pressable>
              ) : null}
              {canWrite && viewerPhoto ? (
                <Pressable onPress={() => removePhoto(viewerPhoto)} hitSlop={10}>
                  <Trash2 size={22} color={c.danger} />
                </Pressable>
              ) : null}
            </View>
          </View>

          {/* Swipeable pages */}
          <View style={{ flex: 1 }}>
            <FlatList
              ref={viewerListRef}
              data={photos}
              keyExtractor={p => p.id}
              extraData={[photos, viewerIndex]}
              horizontal
              pagingEnabled
              scrollEnabled={!zoomed}
              // Full-size photos are heavy: keep only the visible page and its neighbours
              // mounted (the default ~21 ran iOS out of image memory → black photos).
              initialNumToRender={1}
              maxToRenderPerBatch={1}
              windowSize={3}
              showsHorizontalScrollIndicator={false}
              initialScrollIndex={viewerIndex ?? 0}
              getItemLayout={(_, index) => ({ length: pageW, offset: pageW * index, index })}
              onMomentumScrollEnd={onViewerScrollEnd}
              renderItem={renderViewerPage}
            />
          </View>

          {/* Prev / next */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: 12,
              paddingBottom: insets.bottom + 12,
            }}
          >
            <Pressable
              onPress={() => goTo(-1)}
              disabled={viewerIndex === 0}
              hitSlop={10}
              className="w-12 h-12 rounded-full items-center justify-center"
              style={{ backgroundColor: 'rgba(255,255,255,0.12)', opacity: viewerIndex === 0 ? 0.3 : 1 }}
            >
              <ChevronLeft size={26} color="#FFFFFF" />
            </Pressable>
            <Pressable
              onPress={() => goTo(1)}
              disabled={viewerIndex === photos.length - 1}
              hitSlop={10}
              className="w-12 h-12 rounded-full items-center justify-center"
              style={{ backgroundColor: 'rgba(255,255,255,0.12)', opacity: viewerIndex === photos.length - 1 ? 0.3 : 1 }}
            >
              <ChevronRight size={26} color="#FFFFFF" />
            </Pressable>
          </View>
        </GestureHandlerRootView>
      </RNModal>
    </View>
  );
}
