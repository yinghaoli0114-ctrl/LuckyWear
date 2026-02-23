import React, { useState, useRef } from 'react';
import { Camera, Upload, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { resizeImage } from '../lib/imageUtils';

interface PhotoUploadProps {
  onUpload: (base64: string) => void;
  currentPhoto?: string;
}

export const PhotoUpload: React.FC<PhotoUploadProps> = ({ onUpload, currentPhoto }) => {
  const [isCapturing, setIsCapturing] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const resized = await resizeImage(reader.result as string, 600, 800);
        onUpload(resized);
      };
      reader.readAsDataURL(file);
    }
  };

  const startCamera = async () => {
    setIsCapturing(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
      setIsCapturing(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
    }
    setIsCapturing(false);
  };

  const capturePhoto = async () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext('2d');
      if (context) {
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        context.drawImage(videoRef.current, 0, 0);
        const dataUrl = canvasRef.current.toDataURL('image/jpeg');
        const resized = await resizeImage(dataUrl, 600, 800);
        onUpload(resized);
        stopCamera();
      }
    }
  };

  return (
    <div className="space-y-4">
      <div className="relative aspect-[3/4] w-full max-w-sm mx-auto bg-white/5 rounded-[40px] overflow-hidden border-2 border-dashed border-white/10 flex items-center justify-center group">
        {currentPhoto && !isCapturing ? (
          <img src={currentPhoto} alt="User" className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-700" />
        ) : isCapturing ? (
          <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover scale-x-[-1]" />
        ) : (
          <div className="text-center p-8 space-y-6">
            <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mx-auto border border-white/10">
              <Camera className="w-8 h-8 text-white/20" />
            </div>
            <div className="space-y-2">
              <p className="text-lg font-serif italic text-white/60">上传清晰正脸照</p>
              <p className="text-[10px] text-white/30 uppercase tracking-[0.2em] font-bold">Upload Face Photo</p>
            </div>
            <p className="text-xs text-white/20 font-sans leading-relaxed">
              用于识别肤色与气质，定制专属拼贴图<br/>
              Used for skin tone & vibe analysis
            </p>
          </div>
        )}

        <div className="absolute bottom-8 left-0 right-0 flex justify-center gap-6">
          {!isCapturing ? (
            <>
              <button
                onClick={startCamera}
                className="bg-white text-black shadow-2xl p-4 rounded-full hover:bg-white/90 transition-all hover:scale-110"
              >
                <Camera className="w-6 h-6" />
              </button>
              <label className="bg-white text-black shadow-2xl p-4 rounded-full hover:bg-white/90 transition-all cursor-pointer hover:scale-110">
                <Upload className="w-6 h-6" />
                <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
              </label>
            </>
          ) : (
            <>
              <button
                onClick={capturePhoto}
                className="bg-white text-black shadow-2xl p-5 rounded-full hover:bg-white/90 transition-all hover:scale-110"
              >
                <div className="w-4 h-4 bg-black rounded-full animate-pulse" />
              </button>
              <button
                onClick={stopCamera}
                className="bg-white/10 backdrop-blur-xl border border-white/20 p-4 rounded-full hover:bg-white/20 transition-all"
              >
                <X className="w-6 h-6 text-white" />
              </button>
            </>
          )}
        </div>
      </div>
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
};
