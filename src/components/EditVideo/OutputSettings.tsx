import type { AudioMode } from "../../types/Audio";
import { encodingSpeeds, type EncodingSpeed } from "../../types/RenderOptions";
import { multiTrackFormats, videoOutputFormats, type VideoOutputFormat } from "../../types/VideoOutputFormat";

interface OutputSettingsProps {
    outputName: string;
    outputFormat: VideoOutputFormat;
    audioMode: AudioMode;
    encodingSpeed: EncodingSpeed;
    status: "idle" | "processing" | "completed" | "failed";
    progress: number;
    error?: string;
    disabled?: boolean;
    onChange: (field: "outputName" | "outputFormat" | "audioMode" | "encodingSpeed", value: string) => void;
}

export default function OutputSettings({ outputName, outputFormat, audioMode, encodingSpeed, status, progress, error, disabled, onChange }: OutputSettingsProps) {
    return (
        <section className="bg-slate-900 border border-slate-800 rounded-xl p-4 lg:p-5 shadow">
            <h2 className="font-semibold tracking-widest mb-3">
                OUTPUT
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium text-slate-300">Output Name</label>
                    <input
                        type="text"
                        value={outputName}
                        disabled={disabled}
                        onChange={(e) => onChange("outputName", e.target.value)}
                        className="border border-slate-700 bg-slate-950/70 text-slate-100 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                    />
                </div>

                <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium text-slate-300">Output Format</label>
                    <select
                        value={outputFormat}
                        disabled={disabled}
                        onChange={(e) => onChange("outputFormat", e.target.value as VideoOutputFormat)}
                        className="border border-slate-700 bg-slate-950/70 text-slate-100 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {videoOutputFormats.map((format) => (
                            <option key={format} value={format}>
                                {format}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium text-slate-300">Audio Tracks</label>
                    <select
                        value={audioMode}
                        disabled={disabled}
                        onChange={(e) => onChange("audioMode", e.target.value)}
                        className="border border-slate-700 bg-slate-950/70 text-slate-100 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <option value="separate" disabled={!multiTrackFormats.includes(outputFormat)}>Keep separate</option>
                        <option value="merge">Merge into one</option>
                    </select>
                </div>
            </div>

            <details className="mt-4">
                <summary className="w-fit cursor-pointer text-sm font-medium text-slate-400 hover:text-slate-200">
                    Advanced
                </summary>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-3">
                    <div className="flex flex-col gap-2">
                        <label htmlFor="encodingSpeed" className="text-sm font-medium text-slate-300">Encoding Speed</label>
                        <select
                            id="encodingSpeed"
                            value={encodingSpeed}
                            disabled={disabled}
                            onChange={(e) => onChange("encodingSpeed", e.target.value)}
                            className="border border-slate-700 bg-slate-950/70 text-slate-100 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {encodingSpeeds.map(({ value, label }) => (
                                <option key={value} value={value}>
                                    {label}
                                </option>
                            ))}
                        </select>
                        <p className="text-xs text-slate-400">
                            Slower speeds can make smaller files.
                        </p>
                    </div>
                </div>
            </details>

            <div className="flex flex-col gap-3 mt-5">
                {error && (
                    <p className="text-sm text-red-400">
                        {error}
                    </p>
                )}

                {status === "completed" && (
                    <p className="text-sm text-green-400 font-medium">
                        Completed successfully
                    </p>
                )}

                {status === "failed" && (
                    <p className="text-sm text-red-400 font-medium">
                        Render failed
                    </p>
                )}

                {status === "processing" ? (
                    <>
                        <p className="text-base font-semibold text-green-500">
                            Rendering...
                        </p>

                        <div className="flex items-center gap-3">
                            <div className="flex-1 bg-slate-800 rounded-lg h-3 overflow-hidden">
                                <div
                                    className="bg-green-600 h-3 transition-all duration-300"
                                    style={{ width: `${progress}%` }}
                                />
                            </div>

                            <span className="text-sm font-medium text-slate-300 w-14 text-right">
                                {progress.toFixed(1)}%
                            </span>
                        </div>
                    </>
                ) : (
                    <button
                        type="submit"
                        className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-lg transition"
                    >
                        Render Timeline
                    </button>
                )}
            </div>
        </section>
    );
}
