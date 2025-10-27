class AudioUpmixer {
    constructor() {
        this.ffmpeg = null;
        this.audioContext = null;
        this.currentFile = null;
        this.processedAudio = null;
        this.ffmpegLoaded = false;
        
        // Visualizer properties
        this.visualizer = null;
        this.audioElement = null;
        this.isPlaying = false;
        this.animationId = null;
        
        this.initializeElements();
        this.setupEventListeners();
        this.initializeFFmpeg();
    }

    initializeElements() {
        this.uploadArea = document.getElementById('uploadArea');
        this.fileInput = document.getElementById('fileInput');
        this.fileInfo = document.getElementById('fileInfo');
        this.fileName = document.getElementById('fileName');
        this.fileSize = document.getElementById('fileSize');
        this.fileDuration = document.getElementById('fileDuration');
        this.processingSection = document.getElementById('processingSection');
        this.progressSection = document.getElementById('progressSection');
        this.resultSection = document.getElementById('resultSection');
        this.processBtn = document.getElementById('processBtn');
        this.downloadBtn = document.getElementById('downloadBtn');
        this.progressFill = document.getElementById('progressFill');
        this.progressText = document.getElementById('progressText');
        this.originalFormat = document.getElementById('originalFormat');
        this.finalBitrate = document.getElementById('finalBitrate');
        this.finalSize = document.getElementById('finalSize');
        
        // Visualizer elements
        this.visualizerSection = document.getElementById('visualizerSection');
        this.visualizerCanvas = document.getElementById('visualizerCanvas');
        this.playBtn = document.getElementById('playBtn');
        this.pauseBtn = document.getElementById('pauseBtn');
        this.stopBtn = document.getElementById('stopBtn');
        this.visualizerType = document.getElementById('visualizerType');
        this.visualizeBtn = document.getElementById('visualizeBtn');
        this.currentChannel = document.getElementById('currentChannel');
        this.currentFreq = document.getElementById('currentFreq');
        this.currentAmp = document.getElementById('currentAmp');
    }

    setupEventListeners() {
        // File upload events
        this.uploadArea.addEventListener('click', () => this.fileInput.click());
        this.fileInput.addEventListener('change', (e) => this.handleFileSelect(e));
        
        // Drag and drop events
        this.uploadArea.addEventListener('dragover', (e) => this.handleDragOver(e));
        this.uploadArea.addEventListener('dragleave', (e) => this.handleDragLeave(e));
        this.uploadArea.addEventListener('drop', (e) => this.handleDrop(e));
        
        // Processing events
        this.processBtn.addEventListener('click', () => this.processAudio());
        this.downloadBtn.addEventListener('click', () => this.downloadProcessedAudio());
        this.visualizeBtn.addEventListener('click', () => this.openVisualizer());
        
        // Visualizer events
        this.playBtn.addEventListener('click', () => this.playAudio());
        this.pauseBtn.addEventListener('click', () => this.pauseAudio());
        this.stopBtn.addEventListener('click', () => this.stopAudio());
        this.visualizerType.addEventListener('change', () => this.changeVisualizerType());
    }

    async initializeFFmpeg() {
        const loadingOverlay = document.getElementById('loadingOverlay');
        const loadingStatus = document.getElementById('loadingStatus');
        
        try {
            // Show loading overlay
            loadingOverlay.style.display = 'flex';
            loadingStatus.textContent = 'Checking for FFmpeg WebAssembly...';
            
            // Wait for FFmpeg to be available
            await this.waitForFFmpeg();
            
            if (typeof FFmpegWASM === 'undefined' || !FFmpegWASM.FFmpeg) {
                throw new Error('FFmpeg library not available');
            }
            
            loadingStatus.textContent = 'Initializing FFmpeg engine...';
            const { FFmpeg } = FFmpegWASM;
            this.ffmpeg = new FFmpeg();
            
            this.ffmpeg.on('log', ({ message }) => {
                console.log('FFmpeg:', message);
            });
            
            this.ffmpeg.on('progress', ({ progress }) => {
                this.updateProgress(progress * 100);
            });
            
            loadingStatus.textContent = 'Loading FFmpeg core...';
            console.log('Loading FFmpeg core...');
            await this.ffmpeg.load();
            this.ffmpegLoaded = true;
            loadingStatus.textContent = 'FFmpeg loaded successfully!';
            console.log('FFmpeg loaded successfully');
            
        } catch (error) {
            console.error('Failed to load FFmpeg:', error);
            loadingStatus.textContent = 'FFmpeg unavailable, using Web Audio API fallback';
            console.log('Falling back to Web Audio API processing');
            this.ffmpegLoaded = false;
        } finally {
            // Hide loading overlay after a short delay
            setTimeout(() => {
                loadingOverlay.style.display = 'none';
            }, 1000);
        }
    }

    async waitForFFmpeg() {
        return new Promise((resolve) => {
            let attempts = 0;
            const maxAttempts = 30; // 30 seconds total
            
            const checkFFmpeg = () => {
                attempts++;
                if (typeof FFmpegWASM !== 'undefined' && FFmpegWASM.FFmpeg) {
                    resolve();
                } else if (attempts >= maxAttempts) {
                    console.log('FFmpeg loading timeout, will use Web Audio API fallback');
                    resolve();
                } else {
                    setTimeout(checkFFmpeg, 1000);
                }
            };
            checkFFmpeg();
        });
    }

    handleDragOver(e) {
        e.preventDefault();
        this.uploadArea.classList.add('dragover');
    }

    handleDragLeave(e) {
        e.preventDefault();
        this.uploadArea.classList.remove('dragover');
    }

    handleDrop(e) {
        e.preventDefault();
        this.uploadArea.classList.remove('dragover');
        
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            this.handleFile(files[0]);
        }
    }

    handleFileSelect(e) {
        const file = e.target.files[0];
        if (file) {
            this.handleFile(file);
        }
    }

    async handleFile(file) {
        if (!file.type.startsWith('audio/')) {
            this.showError('Please select an audio file.');
            return;
        }

        this.currentFile = file;
        this.displayFileInfo(file);
        this.showProcessingOptions();
    }

    displayFileInfo(file) {
        this.fileName.textContent = file.name;
        this.fileSize.textContent = this.formatFileSize(file.size);
        this.originalFormat.textContent = file.type;
        
        // Get audio duration
        this.getAudioDuration(file).then(duration => {
            this.fileDuration.textContent = this.formatDuration(duration);
        });
        
        this.fileInfo.style.display = 'block';
    }

    async getAudioDuration(file) {
        return new Promise((resolve) => {
            const audio = new Audio();
            audio.onloadedmetadata = () => {
                resolve(audio.duration);
            };
            audio.src = URL.createObjectURL(file);
        });
    }

    showProcessingOptions() {
        this.processingSection.style.display = 'block';
    }

    async processAudio() {
        if (!this.currentFile) {
            this.showError('Please select an audio file first.');
            return;
        }

        this.showProgress();
        this.processBtn.disabled = true;
        this.processBtn.textContent = 'Processing...';

        try {
            const bitrate = document.getElementById('bitrate').value;
            const sampleRate = document.getElementById('sampleRate').value;
            
            console.log(`Starting audio processing: ${this.currentFile.name}, bitrate: ${bitrate}kbps, sample rate: ${sampleRate}Hz`);
            
            if (this.ffmpegLoaded && this.ffmpeg) {
                // Use FFmpeg for maximum quality WAV 7.1
                console.log('Using FFmpeg for maximum quality processing...');
                await this.performFFmpegProcessing(bitrate, sampleRate);
            } else {
                // Fallback to Web Audio API approach
                console.log('Using Web Audio API fallback...');
                await this.performWebAudioProcessing(bitrate, sampleRate);
            }
            
            this.showResults();
        } catch (error) {
            console.error('Processing error:', error);
            this.showError(`Failed to process audio: ${error.message}. Please try with a different file or lower quality settings.`);
        } finally {
            this.processBtn.disabled = false;
            this.processBtn.textContent = '🚀 Process Audio';
        }
    }

    async performFFmpegProcessing(bitrate, sampleRate) {
        const inputFileName = 'input.' + this.getFileExtension(this.currentFile.name);
        const outputFileName = 'output.wav';
        
        try {
            // Write input file to FFmpeg
            const inputData = new Uint8Array(await this.currentFile.arrayBuffer());
            await this.ffmpeg.writeFile(inputFileName, inputData);
            
            // Update progress for step 1
            this.updateStep(1, 'active');
            this.updateProgress(10);
            
            // Convert to high quality WAV first for processing
            await this.ffmpeg.exec([
                '-i', inputFileName,
                '-ar', sampleRate,
                '-ac', '2', // Stereo for upmixing
                '-sample_fmt', 's32', // 32-bit samples for maximum quality
                '-f', 'wav',
                'temp.wav'
            ]);
            
            this.updateStep(1, 'completed');
            this.updateStep(2, 'active');
            this.updateProgress(30);
            
            // Create maximum quality 7.1 surround WAV
            try {
                // Use pan filter for professional 7.1 upmixing
                await this.ffmpeg.exec([
                    '-i', 'temp.wav',
                    '-af', 'pan=7.1|FL=FL|FR=FR|FC=0.5*FL+0.5*FR|LFE=0.1*FL+0.1*FR|BL=0.7*FL|BR=0.7*FR|SL=0.5*FL|SR=0.5*FR',
                    '-ar', sampleRate,
                    '-ac', '8', // 7.1 channels
                    '-sample_fmt', 's32', // 32-bit samples for maximum quality
                    '-f', 'wav',
                    outputFileName
                ]);
            } catch (panError) {
                console.log('Pan filter failed, trying channel layout approach:', panError);
                try {
                    // Fallback: Channel layout conversion
                    await this.ffmpeg.exec([
                        '-i', 'temp.wav',
                        '-ar', sampleRate,
                        '-ac', '8',
                        '-sample_fmt', 's32',
                        '-channel_layout', '7.1',
                        '-f', 'wav',
                        outputFileName
                    ]);
                } catch (layoutError) {
                    console.log('Channel layout failed, using basic conversion:', layoutError);
                    // Final fallback: Basic 8-channel conversion
                    await this.ffmpeg.exec([
                        '-i', 'temp.wav',
                        '-ar', sampleRate,
                        '-ac', '8',
                        '-sample_fmt', 's32',
                        '-f', 'wav',
                        outputFileName
                    ]);
                }
            }
            
            this.updateStep(2, 'completed');
            this.updateStep(3, 'active');
            this.updateProgress(60);
            
            // Read the processed file
            const outputData = await this.ffmpeg.readFile(outputFileName);
            this.processedAudio = new Blob([outputData], { type: 'audio/wav' });
            
            this.updateStep(3, 'completed');
            this.updateStep(4, 'active');
            this.updateProgress(90);
            
            this.updateStep(4, 'completed');
            this.updateStep(5, 'active');
            this.updateProgress(100);
            
            // Clean up temporary files
            try {
                await this.ffmpeg.deleteFile(inputFileName);
                await this.ffmpeg.deleteFile('temp.wav');
                await this.ffmpeg.deleteFile(outputFileName);
            } catch (cleanupError) {
                console.log('Cleanup error (non-critical):', cleanupError);
            }
            
            this.updateStep(5, 'completed');
            
        } catch (error) {
            console.error('FFmpeg processing error:', error);
            throw new Error(`FFmpeg processing failed: ${error.message}`);
        }
    }

    async performWebAudioProcessing(bitrate, sampleRate) {
        try {
            this.updateStep(1, 'active');
            this.updateProgress(10);
            
            // Create audio context
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            
            // Load and decode audio file
            const arrayBuffer = await this.currentFile.arrayBuffer();
            const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
            
            this.updateStep(1, 'completed');
            this.updateStep(2, 'active');
            this.updateProgress(30);
            
            // Create 7.1 surround sound by duplicating and panning channels
            const outputBuffer = this.createSurroundBuffer(audioBuffer, sampleRate);
            
            this.updateStep(2, 'completed');
            this.updateStep(3, 'active');
            this.updateProgress(60);
            
            // Convert to WAV format
            const wavData = this.audioBufferToWav(outputBuffer);
            
            this.updateStep(3, 'completed');
            this.updateStep(4, 'active');
            this.updateProgress(90);
            
            // Create FLAC-like output (simplified)
            this.processedAudio = new Blob([wavData], { type: 'audio/wav' });
            
            this.updateStep(4, 'completed');
            this.updateStep(5, 'active');
            this.updateProgress(100);
            
            this.updateStep(5, 'completed');
            
        } catch (error) {
            console.error('Web Audio processing error:', error);
            throw new Error(`Web Audio processing failed: ${error.message}`);
        }
    }

    createSurroundBuffer(inputBuffer, sampleRate) {
        const inputLength = inputBuffer.length;
        const outputLength = Math.floor(inputLength * sampleRate / inputBuffer.sampleRate);
        
        // Create 8-channel output buffer (7.1 surround)
        const outputBuffer = this.audioContext.createBuffer(8, outputLength, sampleRate);
        
        // Get input channels (stereo)
        const leftChannel = inputBuffer.getChannelData(0);
        const rightChannel = inputBuffer.getChannelData(1) || leftChannel; // Mono fallback
        
        // Map to 7.1 channels
        const channels = [
            outputBuffer.getChannelData(0), // FL (Front Left)
            outputBuffer.getChannelData(1), // FR (Front Right)
            outputBuffer.getChannelData(2), // FC (Front Center)
            outputBuffer.getChannelData(3), // LFE (Low Frequency Effects)
            outputBuffer.getChannelData(4), // BL (Back Left)
            outputBuffer.getChannelData(5), // BR (Back Right)
            outputBuffer.getChannelData(6), // SL (Side Left)
            outputBuffer.getChannelData(7)  // SR (Side Right)
        ];
        
        // Fill channels with upmixed audio
        for (let i = 0; i < outputLength; i++) {
            const inputIndex = Math.floor(i * inputLength / outputLength);
            const left = leftChannel[inputIndex] || 0;
            const right = rightChannel[inputIndex] || 0;
            
            // 7.1 upmixing algorithm
            channels[0][i] = left;                                    // FL
            channels[1][i] = right;                                   // FR
            channels[2][i] = (left + right) * 0.5;                   // FC
            channels[3][i] = (left + right) * 0.1;                   // LFE
            channels[4][i] = left * 0.7;                             // BL
            channels[5][i] = right * 0.7;                            // BR
            channels[6][i] = left * 0.5;                             // SL
            channels[7][i] = right * 0.5;                            // SR
        }
        
        return outputBuffer;
    }

    audioBufferToWav(buffer) {
        const length = buffer.length;
        const sampleRate = buffer.sampleRate;
        const numberOfChannels = buffer.numberOfChannels;
        const arrayBuffer = new ArrayBuffer(44 + length * numberOfChannels * 2);
        const view = new DataView(arrayBuffer);
        
        // WAV header
        const writeString = (offset, string) => {
            for (let i = 0; i < string.length; i++) {
                view.setUint8(offset + i, string.charCodeAt(i));
            }
        };
        
        writeString(0, 'RIFF');
        view.setUint32(4, 36 + length * numberOfChannels * 2, true);
        writeString(8, 'WAVE');
        writeString(12, 'fmt ');
        view.setUint32(16, 16, true);
        view.setUint16(20, 1, true);
        view.setUint16(22, numberOfChannels, true);
        view.setUint32(24, sampleRate, true);
        view.setUint32(28, sampleRate * numberOfChannels * 2, true);
        view.setUint16(32, numberOfChannels * 2, true);
        view.setUint16(34, 16, true);
        writeString(36, 'data');
        view.setUint32(40, length * numberOfChannels * 2, true);
        
        // Convert audio data
        let offset = 44;
        for (let i = 0; i < length; i++) {
            for (let channel = 0; channel < numberOfChannels; channel++) {
                const sample = Math.max(-1, Math.min(1, buffer.getChannelData(channel)[i]));
                view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true);
                offset += 2;
            }
        }
        
        return arrayBuffer;
    }

    showProgress() {
        this.progressSection.style.display = 'block';
        this.processingSection.style.display = 'none';
    }

    updateProgress(percentage) {
        this.progressFill.style.width = `${percentage}%`;
        this.progressText.textContent = `${Math.round(percentage)}%`;
    }

    updateStep(stepNumber, status) {
        const step = document.getElementById(`step${stepNumber}`);
        step.className = `step ${status}`;
    }

    showResults() {
        this.progressSection.style.display = 'none';
        this.resultSection.style.display = 'block';
        
        const bitrate = document.getElementById('bitrate').value;
        this.finalBitrate.textContent = `${bitrate} kbps`;
        this.finalSize.textContent = this.formatFileSize(this.processedAudio.size);
        
        // Update format display based on processing method
        const formatElement = document.querySelector('#resultSection .result-item:nth-child(2) .value');
        if (formatElement) {
            formatElement.textContent = this.ffmpegLoaded ? 'WAV 7.1 Surround (Max Quality)' : 'WAV 7.1 Surround';
        }
    }

    downloadProcessedAudio() {
        if (!this.processedAudio) {
            this.showError('No processed audio available for download.');
            return;
        }

        const url = URL.createObjectURL(this.processedAudio);
        const a = document.createElement('a');
        a.href = url;
        a.download = this.getOutputFileName();
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    getOutputFileName() {
        const originalName = this.currentFile.name;
        const nameWithoutExt = originalName.substring(0, originalName.lastIndexOf('.'));
        const quality = this.ffmpegLoaded ? '_max_quality' : '';
        return `${nameWithoutExt}_7.1_surround${quality}.wav`;
    }

    getFileExtension(filename) {
        return filename.split('.').pop().toLowerCase();
    }

    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    formatDuration(seconds) {
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = Math.floor(seconds % 60);
        return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
    }

    showError(message) {
        alert(`Error: ${message}`);
    }

    // Visualizer Methods
    openVisualizer() {
        if (!this.processedAudio) {
            this.showError('No processed audio available for visualization.');
            return;
        }

        this.visualizerSection.style.display = 'block';
        this.resultSection.style.display = 'none';
        
        // Initialize visualizer
        this.initializeVisualizer();
    }

    initializeVisualizer() {
        const canvas = this.visualizerCanvas;
        const ctx = canvas.getContext('2d');
        
        // Set canvas size
        canvas.width = canvas.offsetWidth;
        canvas.height = canvas.offsetHeight;
        
        // Create audio element
        this.audioElement = new Audio();
        this.audioElement.src = URL.createObjectURL(this.processedAudio);
        
        // Initialize Web Audio API for analysis
        this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        this.analyser = this.audioContext.createAnalyser();
        this.source = this.audioContext.createMediaElementSource(this.audioElement);
        
        this.source.connect(this.analyser);
        this.analyser.connect(this.audioContext.destination);
        
        this.analyser.fftSize = 2048;
        this.bufferLength = this.analyser.frequencyBinCount;
        this.dataArray = new Uint8Array(this.bufferLength);
        
        // Initialize visualizer
        this.visualizer = new AIEnhancedVisualizer(canvas, ctx, this.analyser);
        
        // Setup audio event listeners
        this.audioElement.addEventListener('play', () => {
            this.isPlaying = true;
            this.visualizerSection.classList.add('playing');
            this.startVisualization();
        });
        
        this.audioElement.addEventListener('pause', () => {
            this.isPlaying = false;
            this.visualizerSection.classList.remove('playing');
            this.stopVisualization();
        });
        
        this.audioElement.addEventListener('ended', () => {
            this.isPlaying = false;
            this.visualizerSection.classList.remove('playing');
            this.stopVisualization();
        });
    }

    playAudio() {
        if (this.audioElement) {
            this.audioElement.play();
        }
    }

    pauseAudio() {
        if (this.audioElement) {
            this.audioElement.pause();
        }
    }

    stopAudio() {
        if (this.audioElement) {
            this.audioElement.pause();
            this.audioElement.currentTime = 0;
        }
    }

    changeVisualizerType() {
        if (this.visualizer) {
            this.visualizer.setType(this.visualizerType.value);
        }
    }

    startVisualization() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }
        this.animate();
    }

    stopVisualization() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
    }

    animate() {
        if (!this.isPlaying) return;
        
        this.analyser.getByteFrequencyData(this.dataArray);
        this.visualizer.draw(this.dataArray);
        
        // Update info display
        this.updateVisualizerInfo();
        
        this.animationId = requestAnimationFrame(() => this.animate());
    }

    updateVisualizerInfo() {
        // Calculate dominant frequency
        const maxFreq = this.dataArray.indexOf(Math.max(...this.dataArray));
        const frequency = (maxFreq * this.audioContext.sampleRate) / (this.analyser.fftSize * 2);
        
        // Calculate average amplitude
        const average = this.dataArray.reduce((a, b) => a + b) / this.dataArray.length;
        const amplitude = Math.round((average / 255) * 100);
        
        this.currentFreq.textContent = `${Math.round(frequency)} Hz`;
        this.currentAmp.textContent = `${amplitude}%`;
    }
}

// AI-Enhanced Visualizer Class
class AIEnhancedVisualizer {
    constructor(canvas, ctx, analyser) {
        this.canvas = canvas;
        this.ctx = ctx;
        this.analyser = analyser;
        this.type = 'waveform';
        this.particles = [];
        this.time = 0;
        
        // Initialize particles for particle effect
        this.initParticles();
    }

    setType(type) {
        this.type = type;
    }

    initParticles() {
        this.particles = [];
        for (let i = 0; i < 100; i++) {
            this.particles.push({
                x: Math.random() * this.canvas.width,
                y: Math.random() * this.canvas.height,
                vx: (Math.random() - 0.5) * 2,
                vy: (Math.random() - 0.5) * 2,
                size: Math.random() * 3 + 1,
                hue: Math.random() * 360
            });
        }
    }

    draw(dataArray) {
        const ctx = this.ctx;
        const width = this.canvas.width;
        const height = this.canvas.height;
        
        // Clear canvas with gradient background
        const gradient = ctx.createLinearGradient(0, 0, 0, height);
        gradient.addColorStop(0, '#0f0f23');
        gradient.addColorStop(1, '#1a1a2e');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);
        
        this.time += 0.01;
        
        switch (this.type) {
            case 'waveform':
                this.drawWaveform(dataArray, width, height);
                break;
            case 'frequency':
                this.drawFrequencyBars(dataArray, width, height);
                break;
            case 'circular':
                this.drawCircular(dataArray, width, height);
                break;
            case 'particles':
                this.drawParticles(dataArray, width, height);
                break;
            case 'spectrum':
                this.drawSpectrum(dataArray, width, height);
                break;
        }
    }

    drawWaveform(dataArray, width, height) {
        const ctx = this.ctx;
        ctx.beginPath();
        ctx.strokeStyle = `hsl(${(this.time * 50) % 360}, 70%, 60%)`;
        ctx.lineWidth = 2;
        
        const sliceWidth = width / dataArray.length;
        let x = 0;
        
        for (let i = 0; i < dataArray.length; i++) {
            const v = dataArray[i] / 255.0;
            const y = height - (v * height);
            
            if (i === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
            
            x += sliceWidth;
        }
        
        ctx.stroke();
        
        // Add glow effect
        ctx.shadowColor = `hsl(${(this.time * 50) % 360}, 70%, 60%)`;
        ctx.shadowBlur = 20;
        ctx.stroke();
        ctx.shadowBlur = 0;
    }

    drawFrequencyBars(dataArray, width, height) {
        const ctx = this.ctx;
        const barWidth = width / dataArray.length;
        
        for (let i = 0; i < dataArray.length; i++) {
            const barHeight = (dataArray[i] / 255) * height;
            const hue = (i / dataArray.length) * 360;
            
            const gradient = ctx.createLinearGradient(0, height - barHeight, 0, height);
            gradient.addColorStop(0, `hsla(${hue}, 70%, 60%, 0.8)`);
            gradient.addColorStop(1, `hsla(${hue}, 70%, 40%, 0.3)`);
            
            ctx.fillStyle = gradient;
            ctx.fillRect(i * barWidth, height - barHeight, barWidth - 1, barHeight);
        }
    }

    drawCircular(dataArray, width, height) {
        const ctx = this.ctx;
        const centerX = width / 2;
        const centerY = height / 2;
        const radius = Math.min(width, height) / 3;
        
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
        ctx.strokeStyle = `hsla(${(this.time * 30) % 360}, 70%, 60%, 0.3)`;
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // Draw frequency bars in circle
        const barCount = Math.min(dataArray.length, 64);
        const angleStep = (2 * Math.PI) / barCount;
        
        for (let i = 0; i < barCount; i++) {
            const barHeight = (dataArray[i] / 255) * radius * 0.8;
            const angle = i * angleStep;
            const x1 = centerX + Math.cos(angle) * radius;
            const y1 = centerY + Math.sin(angle) * radius;
            const x2 = centerX + Math.cos(angle) * (radius + barHeight);
            const y2 = centerY + Math.sin(angle) * (radius + barHeight);
            
            const hue = (i / barCount) * 360;
            ctx.strokeStyle = `hsl(${hue}, 70%, 60%)`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
        }
    }

    drawParticles(dataArray, width, height) {
        const ctx = this.ctx;
        const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
        const intensity = average / 255;
        
        // Update particles
        this.particles.forEach(particle => {
            particle.x += particle.vx;
            particle.y += particle.vy;
            
            // Bounce off edges
            if (particle.x < 0 || particle.x > width) particle.vx *= -1;
            if (particle.y < 0 || particle.y > height) particle.vy *= -1;
            
            // Keep in bounds
            particle.x = Math.max(0, Math.min(width, particle.x));
            particle.y = Math.max(0, Math.min(height, particle.y));
            
            // Draw particle
            ctx.beginPath();
            ctx.arc(particle.x, particle.y, particle.size * (1 + intensity), 0, 2 * Math.PI);
            ctx.fillStyle = `hsla(${particle.hue}, 70%, 60%, ${0.6 + intensity * 0.4})`;
            ctx.fill();
            
            // Add glow
            ctx.shadowColor = `hsl(${particle.hue}, 70%, 60%)`;
            ctx.shadowBlur = 10;
            ctx.fill();
            ctx.shadowBlur = 0;
        });
    }

    drawSpectrum(dataArray, width, height) {
        const ctx = this.ctx;
        const centerX = width / 2;
        const centerY = height / 2;
        
        // Create spectrum visualization
        for (let i = 0; i < dataArray.length; i++) {
            const value = dataArray[i] / 255;
            const angle = (i / dataArray.length) * Math.PI * 2;
            const radius = value * Math.min(width, height) / 2;
            
            const x = centerX + Math.cos(angle) * radius;
            const y = centerY + Math.sin(angle) * radius;
            
            const hue = (i / dataArray.length) * 360;
            const gradient = ctx.createRadialGradient(centerX, centerY, 0, x, y, radius);
            gradient.addColorStop(0, `hsla(${hue}, 70%, 60%, 0.8)`);
            gradient.addColorStop(1, `hsla(${hue}, 70%, 40%, 0.1)`);
            
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(x, y, 2, 0, 2 * Math.PI);
            ctx.fill();
        }
    }
}

// Initialize the application when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new AudioUpmixer();
});
