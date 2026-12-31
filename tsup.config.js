import { resolve } from 'node:path';
import { defineConfig } from 'tsup';

const common = {
    format: ["esm", "cjs"],
    platform: "browser",
    target: "es2020",
    dts: false,
    sourcemap: true,
    splitting: false,
    treeshaking: false,
    minify: false,
    external: [/^@tensorflow\//, /^@mediapipe\//, /^@ffmpeg\//, "axios", "peerjs", "socket.io-client"],
};

// The WebM build takes its recording format from recordFormat.webm.js, so it never refers to ffmpeg.
const webmRecorder = {
    name: 'webm-recorder',
    setup(build) {
        build.onResolve({ filter: /\/recordFormat\.js$/ }, () => ({
            path: resolve('src/modules/recordFormat.webm.js'),
        }));
    },
};

export default defineConfig([
    { ...common, entry: { index: "src/index.js" } },
    { ...common, entry: { webm: "src/index.js" }, esbuildPlugins: [webmRecorder] },
]);
