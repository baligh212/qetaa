"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";

const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const MAX_AUDIO_BYTES = 3 * 1024 * 1024;
const MAX_RECORDING_SECONDS = 45;

function formatSize(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function extensionForMime(mime: string) {
  const type = mime.toLowerCase().split(";")[0];
  if (type === "audio/mp4") return "m4a";
  if (type === "audio/ogg") return "ogg";
  if (type === "audio/mpeg") return "mp3";
  if (type === "audio/wav" || type === "audio/x-wav") return "wav";
  if (type === "image/png") return "png";
  if (type === "image/webp") return "webp";
  if (type === "image/jpeg") return "jpg";
  return "webm";
}

export default function RequestMediaFields() {
  const imageInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const stopTimerRef = useRef<number | null>(null);
  const elapsedTimerRef = useRef<number | null>(null);
  const audioUrlRef = useRef<string | null>(null);

  const [imageName, setImageName] = useState("");
  const [audioName, setAudioName] = useState("");
  const [audioUrl, setAudioUrl] = useState("");
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState("");

  function clearAudioPreview() {
    if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    audioUrlRef.current = null;
    setAudioUrl("");
  }

  function setAudioPreview(file: File) {
    clearAudioPreview();
    const url = URL.createObjectURL(file);
    audioUrlRef.current = url;
    setAudioUrl(url);
    setAudioName(`${file.name} · ${formatSize(file.size)}`);
  }

  function clearImage() {
    if (imageInputRef.current) imageInputRef.current.value = "";
    setImageName("");
  }

  function clearAudio() {
    if (audioInputRef.current) audioInputRef.current.value = "";
    clearAudioPreview();
    setAudioName("");
    setError("");
  }

  function onImageChange(event: ChangeEvent<HTMLInputElement>) {
    setError("");
    const file = event.target.files?.[0];
    if (!file) {
      setImageName("");
      return;
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > MAX_IMAGE_BYTES) {
      event.target.value = "";
      setImageName("");
      setError("الصورة يجب أن تكون JPG أو PNG أو WebP وبحجم لا يتجاوز 4 MB.");
      return;
    }
    setImageName(`${file.name} · ${formatSize(file.size)}`);
  }

  function onAudioChange(event: ChangeEvent<HTMLInputElement>) {
    setError("");
    const file = event.target.files?.[0];
    if (!file) {
      setAudioName("");
      clearAudioPreview();
      return;
    }
    const allowed = ["audio/webm", "audio/mp4", "audio/ogg", "audio/mpeg", "audio/wav", "audio/x-wav"];
    if (!allowed.includes(file.type.split(";")[0].toLowerCase()) || file.size > MAX_AUDIO_BYTES) {
      event.target.value = "";
      clearAudioPreview();
      setAudioName("");
      setError("الصوت يجب أن يكون بصيغة مدعومة وبحجم لا يتجاوز 3 MB.");
      return;
    }
    setAudioPreview(file);
  }

  function stopRecording() {
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") recorder.stop();
  }

  async function startRecording() {
    setError("");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("التسجيل المباشر غير مدعوم في هذا المتصفح. استخدم خيار إرفاق ملف صوتي.");
      return;
    }

    try {
      clearAudio();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const candidates = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus", "audio/webm"];
      const supported = candidates.find((type) => MediaRecorder.isTypeSupported(type));
      const recorder = supported ? new MediaRecorder(stream, { mimeType: supported }) : new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };

      recorder.onstop = () => {
        if (stopTimerRef.current !== null) window.clearTimeout(stopTimerRef.current);
        if (elapsedTimerRef.current !== null) window.clearInterval(elapsedTimerRef.current);
        stopTimerRef.current = null;
        elapsedTimerRef.current = null;
        streamRef.current?.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        setRecording(false);

        const mimeType = (recorder.mimeType || supported || "audio/webm").split(";")[0].toLowerCase();
        const blob = new Blob(chunksRef.current, { type: mimeType });
        if (!blob.size) {
          setError("لم يتم تسجيل صوت. حاول مرة أخرى.");
          return;
        }
        if (blob.size > MAX_AUDIO_BYTES) {
          setError("التسجيل تجاوز 3 MB. سجّل مقطعاً أقصر ثم حاول مجدداً.");
          return;
        }

        const file = new File([blob], `qetaa-voice-${Date.now()}.${extensionForMime(mimeType)}`, { type: mimeType });
        const input = audioInputRef.current;
        if (!input) return;
        const transfer = new DataTransfer();
        transfer.items.add(file);
        input.files = transfer.files;
        setAudioPreview(file);
      };

      recorder.onerror = () => {
        setError("حدث خطأ أثناء التسجيل. تحقق من إذن الميكروفون.");
        stopRecording();
      };

      recorder.start(1000);
      setRecording(true);
      setElapsed(0);
      elapsedTimerRef.current = window.setInterval(() => setElapsed((value) => value + 1), 1000);
      stopTimerRef.current = window.setTimeout(() => stopRecording(), MAX_RECORDING_SECONDS * 1000);
    } catch {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setRecording(false);
      setError("تعذر تشغيل الميكروفون. اسمح بالوصول إلى الميكروفون ثم أعد المحاولة.");
    }
  }

  useEffect(() => {
    return () => {
      if (stopTimerRef.current !== null) window.clearTimeout(stopTimerRef.current);
      if (elapsedTimerRef.current !== null) window.clearInterval(elapsedTimerRef.current);
      streamRef.current?.getTracks().forEach((track) => track.stop());
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    };
  }, []);

  return (
    <section className="request-media-fields" aria-label="إرفاق صورة أو تسجيل صوتي">
      <div className="request-media-heading">
        <strong>صوّر القطعة أو سجّل وصفاً صوتياً</strong>
        <span>اختياري — يساعد البائع على تحديد القطعة بدقة</span>
      </div>
      <div className="request-media-actions">
        <div className="request-media-option">
          <label className="request-media-button" htmlFor="part-image-input">
            <span aria-hidden="true">📷</span>
            <span>تصوير القطعة / اختيار صورة</span>
          </label>
          <input ref={imageInputRef} id="part-image-input" className="request-media-native-input" type="file" name="part_image" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={onImageChange} />
          {imageName && <div className="request-media-selected"><span>{imageName}</span><button type="button" onClick={clearImage}>إزالة</button></div>}
          <small>صورة واحدة · حتى 4 MB</small>
        </div>
        <div className="request-media-option">
          <button className={recording ? "request-media-button recording" : "request-media-button"} type="button" onClick={recording ? stopRecording : startRecording}>
            <span aria-hidden="true">{recording ? "■" : "🎙️"}</span>
            <span>{recording ? `إيقاف التسجيل · ${elapsed} ث` : "تسجيل وصف صوتي"}</span>
          </button>
          <label className="request-media-choose-audio" htmlFor="part-audio-input">أو اختر ملفاً صوتياً من الجهاز</label>
          <input ref={audioInputRef} id="part-audio-input" className="request-media-native-input" type="file" name="part_audio" accept="audio/webm,audio/mp4,audio/ogg,audio/mpeg,audio/wav,audio/x-wav" onChange={onAudioChange} />
          {audioName && <div className="request-media-selected"><span>{audioName}</span><button type="button" onClick={clearAudio}>إزالة</button></div>}
          {audioUrl && <audio className="request-media-preview" controls preload="metadata" src={audioUrl} />}
          <small>تسجيل حتى 45 ثانية · ملف حتى 3 MB</small>
        </div>
      </div>
      {error && <p className="request-media-error" role="alert">{error}</p>}
      <p className="request-media-privacy">المرفقات خاصة بالطلب، ولا تظهر للعامة. ستتاح لصاحب الطلب والبائعين المعتمدين والإدارة فقط.</p>
    </section>
  );
}
