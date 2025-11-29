export const decodeAudioData = async (
  base64String: string,
  ctx: AudioContext
): Promise<AudioBuffer> => {
  const binaryString = atob(base64String);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }

  // The API returns raw PCM 24kHz mono/stereo usually, need to convert to buffer
  // However, the new TTS model usually returns standard encoded audio if not specified or raw if specified.
  // The guideline example shows manual PCM decoding for 'audio/pcm'.
  // Let's assume we request raw PCM for low latency or standard decoding if easier.
  // For the TTS endpoint example in guidelines, it uses raw PCM decoding.
  
  const dataInt16 = new Int16Array(bytes.buffer);
  const numChannels = 1;
  const sampleRate = 24000;
  
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  
  return buffer;
};

export const playAudioBuffer = (
  buffer: AudioBuffer,
  ctx: AudioContext,
  onEnded?: () => void
): AudioBufferSourceNode => {
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(ctx.destination);
  source.onended = () => {
    if (onEnded) onEnded();
  };
  source.start();
  return source;
};
