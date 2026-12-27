import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  Clapperboard,
  Film,
  ListChecks,
  Loader2,
  Plus,
  Radio,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { isCloudinaryConfigured, uploadToCloudinary } from '../lib/cloudinary';
import { CommunityPost, MediaCategory, MediaItem, MediaType } from '../types';
import { formatDuration, makeId } from '../utils/format';

const UPLOAD_CATEGORIES: MediaCategory[] = [
  'Gaming',
  'Music',
  'Tech',
  'Filmmaking',
  'Travel',
  'Design',
];

type CreateMode = MediaType | 'poll';

interface UploadModalProps {
  open: boolean;
  initialMode?: CreateMode;
  onClose: () => void;
  onPublish: (item: MediaItem, persistable: boolean) => void;
  onStartLive: (item: MediaItem, stream: MediaStream | null) => void;
  onCreatePoll: (post: CommunityPost) => void;
  currentUserId: string;
}

export const UploadModal: React.FC<UploadModalProps> = ({
  open,
  initialMode = 'video',
  onClose,
  onPublish,
  onStartLive,
  onCreatePoll,
  currentUserId,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const livePreviewRef = useRef<HTMLVideoElement>(null);

  const [postType, setPostType] = useState<CreateMode>(initialMode);
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [category, setCategory] = useState<MediaCategory>('Gaming');
  const [previewUrl, setPreviewUrl] = useState('');
  const [mediaKind, setMediaKind] = useState<'image' | 'video'>('image');
  const [fileDurationSec, setFileDurationSec] = useState<number>(35);
  const [fileName, setFileName] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [sizeNotice, setSizeNotice] = useState('');
  const [isLargeFile, setIsLargeFile] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState('');
  const cloudinaryReady = isCloudinaryConfigured();

  // Community Poll state (2 to 4 options)
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);

  // Go Live Studio state
  const [liveAspect, setLiveAspect] = useState<'16:9' | '9:16'>('16:9');
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [cameraStatus, setCameraStatus] = useState<'idle' | 'ready' | 'fallback'>('idle');
  const handedOffStreamRef = useRef(false);

  useEffect(() => {
    if (open) {
      setPostType(initialMode);
    }
  }, [open, initialMode]);

  // Request camera preview when switching to Go Live tab
  useEffect(() => {
    if (!open || postType !== 'live') {
      if (cameraStream && !handedOffStreamRef.current) {
        cameraStream.getTracks().forEach((t) => t.stop());
        setCameraStream(null);
      }
      setCameraStatus('idle');
      return;
    }

    let cancelled = false;
    const startCamera = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        if (!cancelled) setCameraStatus('fallback');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user' },
          audio: true,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        setCameraStream(stream);
        setCameraStatus('ready');
      } catch {
        if (!cancelled) setCameraStatus('fallback');
      }
    };
    startCamera();
    return () => {
      cancelled = true;
    };
  }, [open, postType]);

  useEffect(() => {
    if (livePreviewRef.current && cameraStream) {
      livePreviewRef.current.srcObject = cameraStream;
      livePreviewRef.current.play().catch(() => {});
    }
  }, [cameraStream]);

  if (!open) return null;

  const stopUnusedCamera = () => {
    if (cameraStream && !handedOffStreamRef.current) {
      cameraStream.getTracks().forEach((t) => t.stop());
    }
    setCameraStream(null);
  };

  const resetAndClose = () => {
    if (uploading) return;
    stopUnusedCamera();
    handedOffStreamRef.current = false;
    setTitle('');
    setCaption('');
    setPreviewUrl('');
    setFileName('');
    setSelectedFile(null);
    setSizeNotice('');
    setUploadError('');
    setUploadProgress(0);
    setIsLargeFile(false);
    setPollQuestion('');
    setPollOptions(['', '']);
    setPostType('video');
    onClose();
  };

  const probeDuration = (src: string) => {
    const temp = document.createElement('video');
    temp.preload = 'metadata';
    temp.src = src;
    temp.onloadedmetadata = () => {
      if (Number.isFinite(temp.duration) && temp.duration > 0) {
        setFileDurationSec(Math.round(temp.duration));
      }
    };
  };

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    setFileName(file.name);
    setSelectedFile(file);
    setUploadError('');
    const isVid = file.type.startsWith('video/');
    setMediaKind(isVid ? 'video' : 'image');

    if (cloudinaryReady) {
      const objUrl = URL.createObjectURL(file);
      setPreviewUrl(objUrl);
      setIsLargeFile(false);
      setSizeNotice('');
      if (isVid) probeDuration(objUrl);
      return;
    }

    const maxPersistBytes = 2.8 * 1024 * 1024;
    if (file.size > maxPersistBytes) {
      const objUrl = URL.createObjectURL(file);
      setPreviewUrl(objUrl);
      setIsLargeFile(true);
      setSizeNotice(
        'Configure VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET to upload large files permanently to the cloud.'
      );
      if (isVid) probeDuration(objUrl);
    } else {
      setIsLargeFile(false);
      setSizeNotice('');
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        setPreviewUrl(result);
        if (isVid && result) probeDuration(result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddPollOption = () => {
    setPollOptions((prev) => (prev.length < 4 ? [...prev, ''] : prev));
  };

  const handleRemovePollOption = (idx: number) => {
    setPollOptions((prev) => (prev.length > 2 ? prev.filter((_, i) => i !== idx) : prev));
  };

  const validPollOptions = pollOptions.map((o) => o.trim()).filter(Boolean);
  const canSubmitPoll = pollQuestion.trim().length > 0 && validPollOptions.length >= 2;

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploading) return;
    setUploadError('');

    if (postType === 'poll') {
      if (!canSubmitPoll) return;
      const newPoll: CommunityPost = {
        id: makeId('poll'),
        creatorId: currentUserId,
        question: pollQuestion.trim(),
        options: validPollOptions.map((text, idx) => ({
          id: `opt_${idx}_${Date.now()}`,
          text,
          votes: 0,
        })),
        votedOptionId: null,
        createdAt: 'Just now',
        createdAtTs: Date.now(),
        likes: 0,
        commentsCount: 0,
        isUserPost: true,
      };
      onCreatePoll(newPoll);
      resetAndClose();
      return;
    }

    const cleanTitle = title.trim() || caption.trim();
    if (!cleanTitle) return;

    if (postType === 'live') {
      const liveItem: MediaItem = {
        id: makeId('live'),
        type: 'live',
        creatorId: currentUserId,
        title: cleanTitle,
        caption: caption.trim() || 'Broadcasting live right now — drop a note in chat!',
        category,
        mediaUrl: '',
        mediaKind: 'image',
        posterTheme: {
          bg: 'linear-gradient(135deg, #2d1118 0%, #101015 55%, #171828 100%)',
          accent: '#ff4747',
          label: 'Live Studio',
          motif: 'rings',
        },
        isLive: true,
        aspectRatio: liveAspect,
        viewerCount: Math.floor(Math.random() * 24) + 12,
        isUserHost: true,
        views: 1,
        likes: 0,
        dislikes: 0,
        shares: 0,
        uploadedAt: 'Streaming now',
        createdAtTs: Date.now(),
        isUserUpload: true,
        comments: [],
      };
      handedOffStreamRef.current = true;
      const activeStream = cameraStream;
      onStartLive(liveItem, activeStream);
      resetAndClose();
      return;
    }

    let finalMediaUrl = previewUrl;
    let finalMediaKind = mediaKind;
    let finalDurationSec = fileDurationSec;
    let finalPersistable = !isLargeFile;

    if (selectedFile && cloudinaryReady) {
      setUploading(true);
      setUploadProgress(2);
      try {
        const res = await uploadToCloudinary(selectedFile, (pct) => {
          setUploadProgress(pct);
        });
        finalMediaUrl = res.secureUrl;
        finalMediaKind = res.resourceType === 'video' ? 'video' : 'image';
        if (res.durationSec) finalDurationSec = res.durationSec;
        finalPersistable = true;
      } catch (err) {
        setUploadError(
          err instanceof Error ? err.message : 'Upload to Cloudinary failed. Please try again.'
        );
        setUploading(false);
        return;
      }
      setUploading(false);
    }

    const newItem: MediaItem = {
      id: makeId(postType),
      type: postType,
      creatorId: currentUserId,
      title: cleanTitle,
      caption: caption.trim() || cleanTitle,
      description: caption.trim() || cleanTitle,
      category,
      mediaUrl: finalMediaUrl,
      mediaKind: finalMediaKind,
      posterTheme: !finalMediaUrl
        ? {
            bg: 'linear-gradient(135deg, #231618 0%, #111115 60%, #191d28 100%)',
            accent: '#ff4747',
            label:
              postType === 'video'
                ? 'Vynex Video'
                : postType === 'short'
                  ? 'Vynex Short'
                  : 'Photo Moment',
            motif: postType === 'video' ? 'grid' : postType === 'short' ? 'rings' : 'waves',
          }
        : undefined,
      duration:
        postType === 'video'
          ? formatDuration(finalMediaKind === 'video' ? finalDurationSec : 240)
          : postType === 'short'
            ? formatDuration(finalMediaKind === 'video' ? finalDurationSec : 22)
            : undefined,
      durationSec:
        postType === 'video'
          ? finalMediaKind === 'video'
            ? finalDurationSec
            : 240
          : finalMediaKind === 'video'
            ? finalDurationSec
            : 22,
      audioLabel: postType === 'short' ? 'Original audio' : undefined,
      views: 1,
      likes: 0,
      dislikes: 0,
      shares: 0,
      uploadedAt: 'Just now',
      createdAtTs: Date.now(),
      isUserUpload: true,
      comments: [],
    };

    onPublish(newItem, finalPersistable);
    resetAndClose();
  };

  const TYPE_OPTIONS: { id: CreateMode; label: string; desc: string; icon: React.ReactNode }[] = [
    { id: 'video', label: 'Long Video', desc: 'Watch feed', icon: <Film className="w-4 h-4" /> },
    { id: 'short', label: 'Short', desc: 'Vertical clip', icon: <Clapperboard className="w-4 h-4" /> },
    { id: 'live', label: 'Live Stream', desc: 'Broadcast room', icon: <Radio className="w-4 h-4" /> },
    {
      id: 'poll',
      label: 'Community Poll',
      desc: 'Ask subscribers',
      icon: <ListChecks className="w-4 h-4" />,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
      onClick={resetAndClose}
      role="dialog"
      aria-modal="true"
      aria-label="Create and upload"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[90vh] rounded-2xl bg-[#121217] border border-white/[0.1] shadow-2xl flex flex-col overflow-hidden animate-modal-in"
      >
        <div className="px-5 py-4 border-b border-white/[0.07] flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-white">
            {postType === 'live'
              ? 'Go Live Studio'
              : postType === 'poll'
                ? 'Create Community Poll'
                : 'Create & Upload'}
          </h2>
          <button
            onClick={resetAndClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/[0.08]"
            aria-label="Close upload modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handlePublish} className="overflow-y-auto px-5 py-5 space-y-5">
          {/* Format Selector */}
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-2">Choose mode</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {TYPE_OPTIONS.map((opt) => {
                const active = postType === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPostType(opt.id)}
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      active
                        ? 'bg-white/[0.09] border-[#ff4747] text-white'
                        : 'bg-[#17171d] border-white/[0.07] text-zinc-300 hover:bg-[#1e1e26]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-[12px] font-semibold">
                      <span className={active ? 'text-[#ff4747]' : 'text-zinc-400'}>{opt.icon}</span>
                      <span className="truncate">{opt.label}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-zinc-500 truncate">{opt.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {postType === 'poll' ? (
            /* Create Community Poll Form (2 to 4 options) */
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="poll-question"
                  className="block text-xs font-medium text-zinc-400 mb-1.5"
                >
                  Ask your community a question
                </label>
                <textarea
                  id="poll-question"
                  rows={2}
                  value={pollQuestion}
                  onChange={(e) => setPollQuestion(e.target.value)}
                  placeholder="e.g. Which video should I drop this Friday?"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#18181f] border border-white/[0.09] text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/30 resize-none"
                  required
                />
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-medium text-zinc-400">
                    Poll options ({pollOptions.length}/4)
                  </label>
                  {pollOptions.length < 4 && (
                    <button
                      type="button"
                      onClick={handleAddPollOption}
                      className="text-xs font-semibold text-[#ff4747] hover:underline inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add option
                    </button>
                  )}
                </div>

                {pollOptions.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={opt}
                      onChange={(e) =>
                        setPollOptions((prev) =>
                          prev.map((v, i) => (i === idx ? e.target.value : v))
                        )
                      }
                      placeholder={`Option ${idx + 1}`}
                      className="flex-1 h-10 px-3.5 rounded-xl bg-[#18181f] border border-white/[0.09] text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/30"
                      required={idx < 2}
                    />
                    {pollOptions.length > 2 && (
                      <button
                        type="button"
                        onClick={() => handleRemovePollOption(idx)}
                        className="w-9 h-9 rounded-lg flex items-center justify-center text-zinc-500 hover:text-[#ff4747] hover:bg-white/[0.08] transition-colors shrink-0"
                        aria-label={`Remove option ${idx + 1}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-zinc-500">
                Your poll will appear on your channel&apos;s Community tab and in the Home Feed.
              </p>
            </div>
          ) : postType === 'live' ? (
            /* Go Live Studio Preview */
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-zinc-400">Stream layout</span>
                <div className="inline-flex p-1 rounded-xl bg-[#0d0d12] border border-white/[0.07]">
                  {(['16:9', '9:16'] as const).map((ratio) => (
                    <button
                      key={ratio}
                      type="button"
                      onClick={() => setLiveAspect(ratio)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                        liveAspect === ratio
                          ? 'bg-white text-[#0a0a0d]'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {ratio === '16:9' ? 'Long Video' : 'Short / Mobile'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="w-full rounded-2xl bg-black border border-white/[0.09] overflow-hidden p-3 flex justify-center">
                <div
                  className={`relative rounded-xl overflow-hidden bg-gradient-to-br from-[#2a1216] via-[#121218] to-[#171c28] flex items-center justify-center ${
                    liveAspect === '9:16' ? 'w-44 aspect-[9/16]' : 'w-full aspect-video max-h-60'
                  }`}
                >
                  {cameraStatus === 'ready' && cameraStream ? (
                    <video
                      ref={livePreviewRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover scale-x-[-1]"
                    />
                  ) : (
                    <div className="text-center px-4 space-y-2">
                      {cameraStatus === 'fallback' ? (
                        <CameraOff className="w-8 h-8 text-zinc-400 mx-auto" />
                      ) : (
                        <Camera className="w-8 h-8 text-zinc-400 mx-auto animate-pulse" />
                      )}
                      <p className="text-xs font-medium text-zinc-200">
                        {cameraStatus === 'fallback'
                          ? 'Simulated studio stream ready'
                          : 'Connecting camera preview...'}
                      </p>
                      <p className="text-[11px] text-zinc-500">
                        {cameraStatus === 'fallback'
                          ? 'Camera unavailable or denied — you can still broadcast live.'
                          : 'Approve camera access to preview yourself.'}
                      </p>
                    </div>
                  )}

                  <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#ff4747] text-[10px] font-bold text-white">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                    READY
                  </span>
                </div>
              </div>
            </div>
          ) : (
            /* Standard Media File Picker */
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*"
                onChange={(e) => handleFile(e.target.files?.[0])}
                className="hidden"
              />
              {previewUrl ? (
                <div className="relative rounded-2xl overflow-hidden bg-black border border-white/[0.08]">
                  <div
                    className={`w-full max-h-60 flex items-center justify-center bg-black ${
                      postType === 'short' ? 'aspect-[9/16] max-w-[170px] mx-auto' : 'aspect-video'
                    }`}
                  >
                    {mediaKind === 'video' ? (
                      <video src={previewUrl} controls playsInline className="w-full h-full object-contain" />
                    ) : (
                      <img src={previewUrl} alt="Upload preview" className="w-full h-full object-cover" />
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => {
                      setPreviewUrl('');
                      setFileName('');
                      setSelectedFile(null);
                      setSizeNotice('');
                      setUploadError('');
                      setIsLargeFile(false);
                    }}
                    className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-black/75 text-white flex items-center justify-center hover:bg-black disabled:opacity-50"
                    aria-label="Remove file"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  {fileName && (
                    <p className="px-3 py-2 text-xs text-zinc-400 bg-[#14141a] truncate">
                      {fileName}
                    </p>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleFile(e.dataTransfer.files?.[0]);
                  }}
                  className="w-full py-8 px-4 rounded-2xl border border-dashed border-white/20 hover:border-[#ff4747]/70 bg-[#16161c] hover:bg-[#1a1a22] transition-colors flex flex-col items-center justify-center text-center gap-2"
                >
                  <span className="w-11 h-11 rounded-full bg-white/[0.06] flex items-center justify-center text-zinc-200">
                    <Upload className="w-5 h-5" />
                  </span>
                  <p className="text-sm font-medium text-white">Select image or video from device</p>
                  <p className="text-xs text-zinc-500">MP4, WebM, JPG, PNG — or drag and drop here</p>
                </button>
              )}
              {sizeNotice && <p className="mt-2 text-xs text-amber-400">{sizeNotice}</p>}
              {uploadError && <p className="mt-2 text-xs text-[#ff6b6b] font-medium">{uploadError}</p>}
              {uploading && (
                <div className="mt-3 space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-zinc-300">
                    <span className="inline-flex items-center gap-1.5">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#ff4747]" />
                      Uploading to cloud storage...
                    </span>
                    <span className="font-mono tabular-nums">{uploadProgress}%</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-white/[0.1] overflow-hidden">
                    <div
                      className="h-full bg-[#ff4747] rounded-full transition-all duration-150"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {postType !== 'poll' && (
            <>
              {/* Title */}
              <div>
                <label htmlFor="upload-title" className="block text-xs font-medium text-zinc-400 mb-1.5">
                  {postType === 'live' ? 'Stream title' : 'Title'}
                </label>
                <input
                  id="upload-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    postType === 'live'
                      ? 'e.g. Late-night editing & Q&A...'
                      : postType === 'video'
                        ? 'Give your video a compelling title...'
                        : 'Short headline or moment title...'
                  }
                  className="w-full h-10 px-3.5 rounded-xl bg-[#18181f] border border-white/[0.09] text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/30"
                  required
                />
              </div>

              {/* Caption / Description */}
              <div>
                <label htmlFor="upload-caption" className="block text-xs font-medium text-zinc-400 mb-1.5">
                  Caption / Description
                </label>
                <textarea
                  id="upload-caption"
                  rows={2}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder={
                    postType === 'live'
                      ? 'Tell viewers what this live session is about...'
                      : 'Share the story, gear notes, or context behind this post...'
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#18181f] border border-white/[0.09] text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/30 resize-none"
                />
              </div>

              {/* Category */}
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-2">Category</label>
                <div className="flex flex-wrap gap-2">
                  {UPLOAD_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                        category === cat
                          ? 'bg-white text-[#0a0a0d]'
                          : 'bg-[#1a1a22] text-zinc-300 hover:bg-[#24242e]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Submit */}
          <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-white/[0.06]">
            <button
              type="button"
              disabled={uploading}
              onClick={resetAndClose}
              className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-400 hover:text-white hover:bg-white/[0.06] disabled:opacity-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading || (postType === 'poll' ? !canSubmitPoll : !title.trim())}
              className="px-5 py-2 rounded-xl bg-[#ff4747] hover:bg-[#e63b3b] disabled:bg-zinc-800 disabled:text-zinc-500 text-sm font-semibold text-white inline-flex items-center gap-2 transition-colors"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Uploading {uploadProgress}%</span>
                </>
              ) : (
                <>
                  {postType === 'live' && <Radio className="w-4 h-4" />}
                  {postType === 'live'
                    ? 'Start Live Stream'
                    : postType === 'poll'
                      ? 'Post Poll'
                      : 'Publish now'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
