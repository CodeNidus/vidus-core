/**
 * Recording format of the "vidus-core/webm" build: the browser's own WebM, without ffmpeg.
 */
export default {
    // The browser picks the codecs. Not every browser records H.264 into WebM.
    mimeType: 'video/webm',
    extension: 'webm',
    load: async () => {},
    convert: async (RecordScreen, recordedBlob) => recordedBlob,
    cleanup: () => {},
};
