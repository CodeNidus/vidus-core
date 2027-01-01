/**
 * Recording format of the default build: MP4, converted with ffmpeg.
 * The "vidus-core/webm" build replaces this file with recordFormat.webm.js.
 */
export default {
    mimeType: 'video/webm;codecs=h264,opus',
    extension: 'mp4',

    /**
     * Initialize FFmpeg instance
     */
    load: async (RecordScreen) => {
        try {
            if (!RecordScreen.ffmpeg) {
                const ffmpegModule = await import('@ffmpeg/ffmpeg');
                const { FFmpeg } = ffmpegModule;
                RecordScreen.ffmpeg = new FFmpeg({ log: true });
            }

            if (!RecordScreen.isFFmpegLoaded) {
                await RecordScreen.ffmpeg.load();
                RecordScreen.isFFmpegLoaded = true;
            }
        } catch(error) {
            if (RecordScreen.parent.configs.debug) {
                console.log(error);
            }

            return false;
        }
    },

    /**
     * Convert the recorded WebM to MP4
     * @returns {Promise<Blob>} Processed video blob
     */
    convert: async (RecordScreen, recordedBlob) => {
        if (!RecordScreen.ffmpeg || !RecordScreen.isFFmpegLoaded) {
            console.error('FFmpeg not initialized');
            return recordedBlob;
        }

        const arrayBuffer = await recordedBlob.arrayBuffer();
        const uint8Array = new Uint8Array(arrayBuffer);

        RecordScreen.ffmpeg.writeFile('input.webm', uint8Array);

        await RecordScreen.ffmpeg.exec([
            '-i', 'input.webm',
            '-c:v', 'copy',
            '-c:a', 'aac',
            '-movflags', 'faststart',
            'output.mp4'
        ]);

        const data = await RecordScreen.ffmpeg.readFile('output.mp4');

        return new Blob([data.buffer], { type: 'video/mp4' });
    },

    /**
     * Remove the temporary files
     */
    cleanup: (RecordScreen) => {
        if (RecordScreen.ffmpeg && RecordScreen.isFFmpegLoaded) {
            RecordScreen.ffmpeg.deleteFile('input.webm');
            RecordScreen.ffmpeg.deleteFile('output.mp4');
        }
    },
};
