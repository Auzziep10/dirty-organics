import React, { useEffect, useRef, useState } from "react";
import {
  Crosshair,
  Loader2,
  RotateCcw,
  Upload,
  Eye,
  EyeOff,
  ZoomIn,
  ZoomOut,
  Move,
  Crop,
} from "lucide-react";
import { CameraScreenBox } from "../types/store";
import { DEFAULT_CAMERA_SCREEN_BOX, DEFAULT_SITE_IMAGES } from "../data/defaultStore";

interface CameraCutoutEditorProps {
  cameraImage: string;
  screenImage: string;
  box: CameraScreenBox;
  uploadingCamera: boolean;
  uploadingScreen: boolean;
  onChangeBox: (next: CameraScreenBox) => void;
  onChangeCameraUrl: (url: string) => void;
  onChangeScreenUrl: (url: string) => void;
  onUploadCamera: (file: File) => void;
  onUploadScreen: (file: File) => void;
}

type StageMode = "photo" | "cutout";

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 4;

const clamp = (val: number, min: number, max: number) =>
  Math.max(min, Math.min(max, val));

export function CameraCutoutEditor({
  cameraImage,
  screenImage,
  box,
  uploadingCamera,
  uploadingScreen,
  onChangeBox,
  onChangeCameraUrl,
  onChangeScreenUrl,
  onUploadCamera,
  onUploadScreen,
}: CameraCutoutEditorProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [mode, setMode] = useState<StageMode>(screenImage ? "photo" : "cutout");
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [panStart, setPanStart] = useState<{
    clientX: number;
    clientY: number;
    startX: number;
    startY: number;
  } | null>(null);

  const photoZoom = box.photoZoom ?? 1;
  const photoX = box.photoX ?? 50;
  const photoY = box.photoY ?? 50;
  const photoFit = box.photoFit ?? "cover";

  const latestRef = useRef({ box, onChangeBox, mode, screenImage });
  latestRef.current = { box, onChangeBox, mode, screenImage };

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const handleWheel = (e: WheelEvent) => {
      const { box: curBox, onChangeBox: update, mode: curMode, screenImage: img } =
        latestRef.current;
      if (curMode !== "photo" || !curBox.enabled || !img) return;
      e.preventDefault();
      const currentZoom = curBox.photoZoom ?? 1;
      const nextZoom = Number(
        clamp(currentZoom - e.deltaY * 0.0015, MIN_ZOOM, MAX_ZOOM).toFixed(2)
      );
      update({ ...curBox, photoZoom: nextZoom });
    };
    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, []);

  const getRelativePct = (clientX: number, clientY: number) => {
    const el = stageRef.current;
    if (!el) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100));
    return { x, y };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    if (mode === "photo" && box.enabled && screenImage) {
      setPanStart({
        clientX: e.clientX,
        clientY: e.clientY,
        startX: photoX,
        startY: photoY,
      });
      return;
    }

    const pt = getRelativePct(e.clientX, e.clientY);
    setDragStart(pt);
    onChangeBox({
      ...box,
      enabled: true,
      left: Number(pt.x.toFixed(2)),
      top: Number(pt.y.toFixed(2)),
      width: 1,
      height: 1,
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (panStart) {
      const el = stageRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cutoutW = Math.max(24, (rect.width * box.width) / 100);
      const cutoutH = Math.max(24, (rect.height * box.height) / 100);
      const dxPct = ((e.clientX - panStart.clientX) / cutoutW) * 100;
      const dyPct = ((e.clientY - panStart.clientY) / cutoutH) * 100;
      onChangeBox({
        ...box,
        photoX: Number(clamp(panStart.startX - dxPct, 0, 100).toFixed(1)),
        photoY: Number(clamp(panStart.startY - dyPct, 0, 100).toFixed(1)),
      });
      return;
    }

    if (!dragStart) return;
    const pt = getRelativePct(e.clientX, e.clientY);
    const left = Math.min(dragStart.x, pt.x);
    const top = Math.min(dragStart.y, pt.y);
    const width = Math.max(2, Math.abs(pt.x - dragStart.x));
    const height = Math.max(2, Math.abs(pt.y - dragStart.y));
    onChangeBox({
      ...box,
      enabled: true,
      left: Number(left.toFixed(2)),
      top: Number(top.toFixed(2)),
      width: Number(width.toFixed(2)),
      height: Number(height.toFixed(2)),
    });
  };

  const handlePointerUp = () => {
    setDragStart(null);
    setPanStart(null);
  };

  const handleResetCrop = () => {
    onChangeBox({
      ...box,
      photoZoom: 1,
      photoX: 50,
      photoY: 50,
      photoFit: "cover",
    });
  };

  const handleResetDefault = () => {
    onChangeCameraUrl(DEFAULT_SITE_IMAGES.cameraViewfinder);
    onChangeScreenUrl(DEFAULT_SITE_IMAGES.cameraScreenPhoto);
    onChangeBox({ ...DEFAULT_CAMERA_SCREEN_BOX });
  };

  const adjustZoom = (delta: number) => {
    const next = Number(clamp(photoZoom + delta, MIN_ZOOM, MAX_ZOOM).toFixed(2));
    onChangeBox({ ...box, photoZoom: next });
  };

  const isPanning = Boolean(panStart);
  const canPanPhoto = mode === "photo" && box.enabled && Boolean(screenImage);

  return (
    <div className="border border-neutral-200 bg-white p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[9px] font-medium tracking-[0.18em] text-neutral-400 uppercase">
            06 · INTERACTIVE CAMERA VIEWFINDER CUTOUT
          </p>
          <h3 className="mt-0.5 text-sm font-bold text-black">
            Camera Frame &amp; Manual Screen Cutout
          </h3>
          <p className="mt-1 text-xs text-neutral-500">
            Upload your camera and screen photos,{" "}
            <strong className="font-semibold text-black">pan &amp; zoom</strong> the
            photo inside the viewfinder, or switch modes to redraw the cutout area.
          </p>
        </div>

        <button
          type="button"
          onClick={handleResetDefault}
          className="inline-flex items-center gap-1.5 border border-neutral-300 bg-white px-3 py-1.5 text-[10px] font-medium tracking-[0.14em] text-neutral-600 uppercase transition hover:border-black hover:text-black"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Hasselblad Default
        </button>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left: Interactive Stage */}
        <div className="flex flex-col items-center lg:col-span-6">
          {/* Interaction Mode Toggle */}
          <div className="mb-3 inline-flex w-full max-w-[380px] border border-neutral-300 bg-[#fafafa] p-0.5">
            <button
              type="button"
              onClick={() => setMode("photo")}
              className={`flex flex-1 items-center justify-center gap-1.5 py-1.5 text-[10px] font-semibold tracking-[0.12em] uppercase transition ${
                mode === "photo"
                  ? "bg-black text-white"
                  : "text-neutral-600 hover:text-black"
              }`}
            >
              <Move className="h-3 w-3" />
              Crop / Pan Photo
            </button>
            <button
              type="button"
              onClick={() => setMode("cutout")}
              className={`flex flex-1 items-center justify-center gap-1.5 py-1.5 text-[10px] font-semibold tracking-[0.12em] uppercase transition ${
                mode === "cutout"
                  ? "bg-black text-white"
                  : "text-neutral-600 hover:text-black"
              }`}
            >
              <Crop className="h-3 w-3" />
              Draw Cutout Box
            </button>
          </div>

          <div
            ref={stageRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={`relative w-full max-w-[380px] select-none overflow-hidden border border-neutral-200 bg-white ${
              canPanPhoto
                ? isPanning
                  ? "cursor-grabbing"
                  : "cursor-grab"
                : "cursor-crosshair"
            }`}
            style={{ touchAction: "none" }}
          >
            <img
              src={cameraImage}
              alt="Camera frame for cutout"
              draggable={false}
              className="block w-full select-none"
            />

            {box.enabled && (
              <div
                className="pointer-events-none absolute overflow-hidden border-2 border-dashed border-emerald-500 bg-black/85 shadow-[0_0_0_9999px_rgba(0,0,0,0.06)]"
                style={{
                  left: `${box.left}%`,
                  top: `${box.top}%`,
                  width: `${box.width}%`,
                  height: `${box.height}%`,
                  borderRadius: `${box.borderRadius}px`,
                }}
              >
                {screenImage ? (
                  <img
                    src={screenImage}
                    alt="Viewfinder screen preview"
                    draggable={false}
                    className="h-full w-full select-none"
                    style={{
                      objectFit: photoFit,
                      objectPosition: `${photoX}% ${photoY}%`,
                      transform: `scale(${photoZoom})`,
                      transformOrigin:
                        photoZoom < 1 ? "50% 50%" : `${photoX}% ${photoY}%`,
                    }}
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[9px] font-semibold tracking-[0.14em] text-white/70 uppercase">
                    SCREEN BLANK
                  </div>
                )}

                {box.showCrosshair && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="absolute h-[1px] w-[42%] bg-black/75" />
                    <span className="absolute h-[42%] w-[1px] bg-black/75" />
                  </div>
                )}
              </div>
            )}
          </div>

          <p className="mt-2.5 flex items-center gap-1.5 text-[10px] text-neutral-500">
            {canPanPhoto ? (
              <>
                <Move className="h-3 w-3 text-emerald-600" />
                Drag to reposition photo · Scroll wheel to zoom in/out.
              </>
            ) : (
              <>
                <Crosshair className="h-3 w-3 text-emerald-600" />
                Click and drag on the camera image to redraw the cutout box.
              </>
            )}
          </p>
        </div>

        {/* Right: Precision Controls & Uploads */}
        <div className="space-y-5 lg:col-span-6">
          {/* Camera Image Upload */}
          <div className="border border-neutral-200 bg-[#fafafa] p-4">
            <label className="block text-[10px] font-semibold tracking-[0.16em] text-neutral-500 uppercase">
              1. Camera Body Image
            </label>
            <div className="mt-2 flex items-center gap-2">
              <input
                type="text"
                value={cameraImage}
                onChange={(e) => onChangeCameraUrl(e.target.value)}
                placeholder="/images/camera-body.jpg or URL..."
                className="min-w-0 flex-1 border border-neutral-300 bg-white px-2.5 py-1.5 text-[11px] text-black outline-none focus:border-black"
              />
              <label className="inline-flex cursor-pointer items-center gap-1.5 border border-neutral-300 bg-white px-3 py-1.5 text-[10px] font-semibold tracking-[0.12em] text-black uppercase transition hover:border-black">
                {uploadingCamera ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                Upload
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onUploadCamera(f);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
          </div>

          {/* Screen Image Upload + Crop & Zoom */}
          <div className="border border-neutral-200 bg-[#fafafa] p-4">
            <div className="flex items-center justify-between">
              <label className="block text-[10px] font-semibold tracking-[0.16em] text-neutral-500 uppercase">
                2. Photo Inside Camera Screen
              </label>
              {screenImage && (
                <button
                  type="button"
                  onClick={() => onChangeScreenUrl("")}
                  className="text-[10px] font-medium text-neutral-500 underline hover:text-black"
                >
                  Make Blank
                </button>
              )}
            </div>
            <div className="mt-2 flex items-center gap-2">
              <input
                type="text"
                value={screenImage}
                onChange={(e) => onChangeScreenUrl(e.target.value)}
                placeholder="Leave blank for empty screen or paste URL..."
                className="min-w-0 flex-1 border border-neutral-300 bg-white px-2.5 py-1.5 text-[11px] text-black outline-none focus:border-black"
              />
              <label className="inline-flex cursor-pointer items-center gap-1.5 border border-neutral-300 bg-white px-3 py-1.5 text-[10px] font-semibold tracking-[0.12em] text-black uppercase transition hover:border-black">
                {uploadingScreen ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                Upload
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onUploadScreen(f);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>

            {screenImage && (
              <div className="mt-4 space-y-3 border-t border-neutral-200 pt-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[9.5px] font-semibold tracking-[0.14em] text-neutral-500 uppercase">
                    Photo Crop &amp; Zoom
                  </span>
                  <div className="flex items-center gap-2">
                    <div className="inline-flex border border-neutral-300 bg-white p-0.5">
                      <button
                        type="button"
                        onClick={() => onChangeBox({ ...box, photoFit: "cover" })}
                        className={`px-2 py-0.5 text-[9px] font-semibold tracking-[0.1em] uppercase transition ${
                          photoFit === "cover"
                            ? "bg-black text-white"
                            : "text-neutral-600 hover:text-black"
                        }`}
                      >
                        Fill
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeBox({ ...box, photoFit: "contain" })}
                        className={`px-2 py-0.5 text-[9px] font-semibold tracking-[0.1em] uppercase transition ${
                          photoFit === "contain"
                            ? "bg-black text-white"
                            : "text-neutral-600 hover:text-black"
                        }`}
                      >
                        Fit
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={handleResetCrop}
                      className="text-[10px] font-medium text-neutral-500 underline hover:text-black"
                    >
                      Reset Crop
                    </button>
                  </div>
                </div>

                {/* Zoom Slider */}
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-[9px] font-medium tracking-[0.12em] text-neutral-500 uppercase">
                      Zoom
                    </label>
                    <span className="font-mono text-[10px] font-semibold text-black">
                      {Math.round(photoZoom * 100)}%
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => adjustZoom(-0.1)}
                      disabled={photoZoom <= MIN_ZOOM}
                      title="Zoom Out"
                      className="inline-flex h-7 w-7 items-center justify-center border border-neutral-300 bg-white text-black transition hover:border-black disabled:opacity-40"
                    >
                      <ZoomOut className="h-3.5 w-3.5" />
                    </button>
                    <input
                      type="range"
                      min={MIN_ZOOM}
                      max={MAX_ZOOM}
                      step={0.01}
                      value={photoZoom}
                      onChange={(e) =>
                        onChangeBox({
                          ...box,
                          photoZoom: Number(e.target.value),
                        })
                      }
                      className="h-1.5 flex-1 cursor-pointer accent-black"
                    />
                    <button
                      type="button"
                      onClick={() => adjustZoom(0.1)}
                      disabled={photoZoom >= MAX_ZOOM}
                      title="Zoom In"
                      className="inline-flex h-7 w-7 items-center justify-center border border-neutral-300 bg-white text-black transition hover:border-black disabled:opacity-40"
                    >
                      <ZoomIn className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Horizontal & Vertical Crop Position */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label className="text-[9px] font-medium tracking-[0.12em] text-neutral-500 uppercase">
                        Horizontal (X)
                      </label>
                      <span className="font-mono text-[10px] text-neutral-600">
                        {Math.round(photoX)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={0.5}
                      value={photoX}
                      onChange={(e) =>
                        onChangeBox({
                          ...box,
                          photoX: Number(e.target.value),
                        })
                      }
                      className="h-1.5 w-full cursor-pointer accent-black"
                    />
                  </div>
                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label className="text-[9px] font-medium tracking-[0.12em] text-neutral-500 uppercase">
                        Vertical (Y)
                      </label>
                      <span className="font-mono text-[10px] text-neutral-600">
                        {Math.round(photoY)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={0.5}
                      value={photoY}
                      onChange={(e) =>
                        onChangeBox({
                          ...box,
                          photoY: Number(e.target.value),
                        })
                      }
                      className="h-1.5 w-full cursor-pointer accent-black"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Cutout Coordinates & Toggles */}
          <div className="border border-neutral-200 bg-[#fafafa] p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10px] font-semibold tracking-[0.16em] text-neutral-500 uppercase">
                3. Cutout Position &amp; Options
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onChangeBox({ ...box, enabled: !box.enabled })}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[9.5px] font-semibold tracking-[0.1em] uppercase transition ${
                    box.enabled
                      ? "border-black bg-black text-white"
                      : "border-neutral-300 bg-white text-neutral-600"
                  }`}
                >
                  {box.enabled ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                  {box.enabled ? "Cutout Active" : "Cutout Off"}
                </button>
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-[10px] font-medium text-neutral-700">
                  <input
                    type="checkbox"
                    checked={box.showCrosshair}
                    onChange={(e) =>
                      onChangeBox({ ...box, showCrosshair: e.target.checked })
                    }
                    className="accent-black"
                  />
                  Crosshair
                </label>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {(
                [
                  { key: "left", label: "Left %", max: 100 },
                  { key: "top", label: "Top %", max: 100 },
                  { key: "width", label: "Width %", max: 100 },
                  { key: "height", label: "Height %", max: 100 },
                  { key: "borderRadius", label: "Radius px", max: 40 },
                ] as const
              ).map((field) => (
                <div key={field.key}>
                  <label className="block text-[9px] font-medium tracking-[0.12em] text-neutral-500 uppercase">
                    {field.label}
                  </label>
                  <input
                    type="number"
                    step={field.key === "borderRadius" ? 1 : 0.2}
                    min={0}
                    max={field.max}
                    value={box[field.key]}
                    onChange={(e) =>
                      onChangeBox({
                        ...box,
                        [field.key]: Math.max(
                          0,
                          Math.min(field.max, Number(e.target.value) || 0)
                        ),
                      })
                    }
                    className="mt-1 w-full border border-neutral-300 bg-white px-2 py-1 text-xs text-black outline-none focus:border-black"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
