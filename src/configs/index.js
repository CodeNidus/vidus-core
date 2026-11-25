export default {
  debug: false,
  webrtc_url: 'https://api.vidus.app',
  webrtc_connection: 'api.vidus.app',
  peer_secure: true,
  peer_host: 'peer.vidus.app',
  peer_port: '443',
  theme: 'default',
  mediapipe: {
    models: {
      faceDetector: 'https://codenidus.com/videoconference/models/face',
      bodySegmentation: 'https://codenidus.com/videoconference/models/selfie'
    },
    fps: 30
  },
  axios: {
    headers: {}
  },
  authorization: {
    base_url: '/',
    token_retrieve_url: '/api/vidus/userToken',
    tokenProvider: () => localStorage.getItem('codenidus.vidus.package.token') || '',
    headerBuilder: (t) => `Bearer ${t}`,
    response_parser: (data) => data.data,
  },
  aws: {
    bucket_name: 'video-conference-bucket-a',
  },
  development: {
    canvas: {
      enable: false,
    }
  }
}
