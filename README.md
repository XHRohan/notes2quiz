# Notes to Quiz Web App

A simple, sleek web application that transforms your study notes into interactive multiple-choice quizzes using natural language processing.

## Features

- **Simple UI**: Clean, modern interface with no unnecessary complexity
- **Smart Analysis**: Uses NLTK to analyze your notes and extract key concepts
- **Interactive Quizzes**: Generate MCQ questions automatically from your text
- **Progress Tracking**: Visual progress bar and question counter
- **Detailed Results**: See your score and review correct/incorrect answers
- **Responsive Design**: Works on desktop and mobile devices

## Tech Stack

**Frontend:**
- HTML5, CSS3, JavaScript (Vanilla - no frameworks)
- Modern CSS with gradients and smooth animations
- Responsive design with mobile support

**Backend:**
- Python Flask
- OpenAI GPT-4o mini for intelligent quiz generation
- NLTK for text chunking and preprocessing
- Flask-CORS for cross-origin requests

## Installation

1. **Clone or download the project files**

2. **Install Python dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

3. **Set up OpenAI API key:**
   - Get your API key from https://platform.openai.com/api-keys
   - Edit the `.env` file and replace `your_openai_api_key_here` with your actual API key:
   ```
   OPENAI_API_KEY=sk-your-actual-api-key-here
   ```

4. **Run the application:**
   ```bash
   python app.py
   ```

5. **Open your browser and go to:**
   ```
   http://localhost:5000
   ```

## How to Use

1. **Enter Your Notes**: Paste your study notes in the text area. The more detailed your notes, the better the quiz will be.

2. **Generate Quiz**: Click "Generate Quiz" and wait for the AI to analyze your notes and create questions.

3. **Take the Quiz**: Answer the multiple-choice questions one by one.

4. **View Results**: See your score and review which questions you got right or wrong.

5. **Create New Quiz**: Start over with different notes or the same notes for practice.

## How It Works

The app uses GPT-4o mini with intelligent text chunking for optimal quiz generation:

- **Smart Chunking**: Uses NLTK to split long notes into optimal-sized chunks (800 chars max)
- **Efficient Processing**: Sends chunks to GPT-4o mini with token-optimized prompts
- **AI-Powered Questions**: GPT-4o mini creates contextually relevant MCQ questions
- **Minimal Token Usage**: Ultra-efficient prompts to minimize API costs
- **Quality Assurance**: Validates and structures AI responses into proper quiz format

## File Structure

```
notes-to-quiz/
├── app.py              # Flask backend server
├── requirements.txt    # Python dependencies
├── templates/
│   └── index.html     # HTML template
├── static/
│   ├── style.css      # CSS styles
│   └── script.js      # JavaScript functionality
└── README.md          # This file
```

## Requirements

- Python 3.7+
- OpenAI API key (get one at https://platform.openai.com/api-keys)
- Internet connection

## Notes

- Uses GPT-4o mini for cost-effective, high-quality quiz generation
- Automatically chunks long texts for optimal processing
- Minimum 50 characters of notes required for quiz generation
- Works with any type of educational content
- Token-optimized prompts minimize API costs
- Typically costs less than $0.01 per quiz generation

## Troubleshooting

If you encounter issues:

1. **API Key Issues**: Make sure your OpenAI API key is correctly set in the `.env` file
2. **Dependencies**: Ensure all dependencies are installed: `pip install -r requirements.txt`
3. **Python Version**: Check that Python 3.7+ is being used
4. **Port**: Ensure port 5000 is available
5. **API Limits**: If you get rate limit errors, wait a moment and try again
6. **Notes Length**: Try with longer, more detailed notes if quiz generation fails
7. **Model Access**: Ensure your OpenAI account has access to GPT-4o mini