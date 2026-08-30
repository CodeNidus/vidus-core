import * as FaceDetection from '@tensorflow-models/face-detection';

export default () => {
  const face = {};

  face.initial = async (configs) => {
    try {
      const model = FaceDetection.SupportedModels.MediaPipeFaceDetector;

      const detectorConfig = {
        runtime: 'mediapipe',
        solutionPath: configs.mediapipe.models.faceDetector,
      };

      return await FaceDetection.createDetector(model, detectorConfig);
    } catch(error) {
      if (configs.debug) {
        console.log(error);
      }

      return false;
    }
  };

  face.detect = async (faceDetector, canvas) => {
    faceDetector.positions = await faceDetector.detector.estimateFaces(canvas, {
      flipHorizontal: false
    });
  };

  face.getNullBox = () => {
    return {
      width: 0,
      height: 0,
      posX: 0,
      posY: 0
    };
  }

  return face;
};
