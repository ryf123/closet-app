# Gemini Photo Analyzer

A local web application that allows you to upload photos and analyze them using Google's Gemini AI model. Simply provide a prompt and an image, and get AI-powered insights about your photos.

## Features

- 📸 **Image Upload**: Drag and drop or click to upload images
- 🤖 **AI Analysis**: Powered by Google's Gemini 1.5 Flash model
- 💬 **Custom Prompts**: Ask specific questions about your images
- 🔒 **Local Storage**: API key stored locally in your browser
- 📱 **Responsive Design**: Works on desktop and mobile devices
- ⚡ **Real-time Analysis**: Get instant results

## Setup Instructions

### 1. Get a Gemini API Key

1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Sign in with your Google account
3. Click "Create API Key"
4. Copy your API key

### 2. Run the Application

1. Open `index.html` in your web browser
2. Enter your Gemini API key in the provided field
3. Upload an image by dragging and dropping or clicking the upload area
4. Enter your analysis prompt
5. Click "Analyze Image" to get AI-powered insights

## Usage Examples

### Basic Analysis
- **Prompt**: "What do you see in this image?"
- **Result**: Detailed description of objects, people, and scenes

### Specific Questions
- **Prompt**: "What colors are dominant in this image?"
- **Result**: Color analysis and palette information

### Technical Analysis
- **Prompt**: "Analyze the composition and lighting of this photograph"
- **Result**: Technical photography insights

### Object Detection
- **Prompt**: "List all the objects you can identify in this image"
- **Result**: Comprehensive object inventory

## File Structure

```
closet-app/
├── index.html          # Main HTML file
├── styles.css          # CSS styling
├── script.js           # JavaScript functionality
└── README.md           # This file
```

## Technical Details

- **Frontend**: Pure HTML, CSS, and JavaScript (no frameworks required)
- **AI Model**: Google Gemini 1.5 Flash
- **Image Support**: All common image formats (JPEG, PNG, GIF, WebP, etc.)
- **File Size Limit**: 10MB maximum
- **Storage**: API key stored in browser's localStorage

## Privacy & Security

- Your API key is stored locally in your browser only
- Images are processed directly by Google's Gemini API
- No data is stored on external servers
- All communication is encrypted via HTTPS

## Troubleshooting

### Common Issues

1. **"Analysis failed" error**
   - Check that your API key is correct
   - Ensure you have sufficient API quota
   - Verify the image file is valid and under 10MB

2. **Image not uploading**
   - Make sure the file is an image format
   - Check file size is under 10MB
   - Try refreshing the page

3. **API key not saving**
   - Check if localStorage is enabled in your browser
   - Try clearing browser cache and re-entering the key

### Browser Compatibility

- Chrome 60+
- Firefox 55+
- Safari 12+
- Edge 79+

## API Usage

This application uses the Google Gemini API. Make sure to:
- Monitor your API usage in the Google AI Studio console
- Set up billing if you exceed the free tier limits
- Keep your API key secure and don't share it publicly

## License

This project is open source and available under the MIT License.
