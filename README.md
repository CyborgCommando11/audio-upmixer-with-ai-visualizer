# Audio Upmixer - Lossless 7.1 Surround Sound Converter

A modern web application that converts audio files to lossless compressed 7.1 surround sound with enhanced bitrate using WebAssembly and FFmpeg.

## Features

- �� **Audio Upload**: Drag & drop or browse to select audio files
- 🔄 **Format Conversion**: Supports MP3, WAV, FLAC, AAC, OGG, M4A input formats
- 🎧 **7.1 Surround Upmixing**: Converts stereo/mono audio to 7.1 surround sound
- 💾 **Lossless Compression**: Outputs high-quality FLAC format
- ⚙️ **Customizable Settings**: Adjustable bitrate and sample rate
- 📱 **Responsive Design**: Works on desktop and mobile devices
- 🚀 **Real-time Processing**: Live progress tracking with WebAssembly

## How It Works

1. **Upload**: Select or drag & drop an audio file
2. **Configure**: Choose your desired bitrate and sample rate
3. **Process**: The app uses FFmpeg WebAssembly to:
   - Convert the input audio to a processable format
   - Apply 7.1 surround sound upmixing
   - Compress to lossless FLAC format
4. **Download**: Get your enhanced audio file

## Technical Details

- **Upmixing Algorithm**: Uses FFmpeg's built-in surround filter for 7.1 channel expansion
- **Lossless Compression**: FLAC format with configurable compression levels
- **Bitrate Options**: From CD quality (1411 kbps) to master quality (11289 kbps)
- **Sample Rates**: 44.1 kHz to 192 kHz support
- **Browser Compatibility**: Modern browsers with WebAssembly support

## Getting Started

### Prerequisites

- Modern web browser with WebAssembly support
- Python 3 (for local development server)

### Installation

1. Clone or download this repository
2. Navigate to the project directory
3. Start the local server:

```bash
python3 -m http.server 8000
```

4. Open your browser and go to `http://localhost:8000`

### Usage

1. Open the web application in your browser
2. Drag and drop an audio file or click to browse
3. Select your desired bitrate and sample rate
4. Click "Process Audio" and wait for completion
5. Download your enhanced 7.1 surround sound file

## Supported Formats

### Input Formats
- MP3
- WAV
- FLAC
- AAC
- OGG
- M4A

### Output Format
- FLAC 7.1 Surround Sound (Lossless)

## Browser Requirements

- Chrome 57+
- Firefox 52+
- Safari 11+
- Edge 16+

## Performance Notes

- Processing time depends on file size and selected quality settings
- Larger files and higher bitrates will take longer to process
- The application runs entirely in the browser - no server-side processing required

## License

MIT License - feel free to use and modify as needed.

## Contributing

Contributions are welcome! Please feel free to submit issues and pull requests.

## Troubleshooting

- **FFmpeg loading issues**: Ensure your browser supports WebAssembly
- **File upload problems**: Check that your file is a supported audio format
- **Processing errors**: Try with a smaller file or lower quality settings
- **Download issues**: Ensure your browser allows file downloads

## Future Enhancements

- Support for more input formats
- Additional upmixing algorithms
- Batch processing capabilities
- Cloud storage integration
- Advanced audio analysis tools
