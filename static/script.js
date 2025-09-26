// Global variables
let currentQuiz = [];
let currentQuestionIndex = 0;
let userAnswers = [];
let score = 0;

// DOM elements
const notesSection = document.getElementById('notes-section');
const quizSection = document.getElementById('quiz-section');
const resultsSection = document.getElementById('results-section');
const notesInput = document.getElementById('notes-input');
const generateBtn = document.getElementById('generate-quiz-btn');
const loading = document.getElementById('loading');
const questionText = document.getElementById('question-text');
const optionsContainer = document.getElementById('options-container');
const nextBtn = document.getElementById('next-btn');
const questionCounter = document.getElementById('question-counter');
const progress = document.getElementById('progress');
const scorePercentage = document.getElementById('score-percentage');
const scoreText = document.getElementById('score-text');
const resultsBreakdown = document.getElementById('results-breakdown');
const restartBtn = document.getElementById('restart-btn');

// Event listeners
generateBtn.addEventListener('click', generateQuiz);
nextBtn.addEventListener('click', nextQuestion);
restartBtn.addEventListener('click', restartQuiz);

// Generate quiz from notes
async function generateQuiz() {
    const notes = notesInput.value.trim();
    
    if (!notes) {
        alert('Please enter some notes first!');
        return;
    }
    
    if (notes.length < 50) {
        alert('Please provide more detailed notes (at least 50 characters) for a better quiz!');
        return;
    }
    
    showLoading(true);
    
    // Start progress updates
    let progressInterval = startProgressUpdates();
    
    try {
        // Increase timeout for rate-limited requests
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 120000); // 2 minutes timeout
        
        const response = await fetch('/generate-quiz', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ notes: notes }),
            signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to generate quiz');
        }
        
        const data = await response.json();
        currentQuiz = data.questions;
        
        if (currentQuiz.length === 0) {
            throw new Error('No questions could be generated from your notes');
        }
        
        startQuiz();
        
    } catch (error) {
        console.error('Error:', error);
        if (error.name === 'AbortError') {
            alert('Request timed out. Please try again with shorter notes or check your internet connection.');
        } else if (error.message.includes('Rate limit')) {
            alert('API rate limit reached. Please wait a moment and try again.');
        } else {
            alert(`Error: ${error.message}. Please try again with different notes.`);
        }
    } finally {
        clearInterval(progressInterval);
        showLoading(false);
    }
}

// Show/hide loading state
function showLoading(show) {
    if (show) {
        loading.classList.remove('hidden');
        generateBtn.disabled = true;
    } else {
        loading.classList.add('hidden');
        generateBtn.disabled = false;
    }
}

// Start progress updates during loading
function startProgressUpdates() {
    const loadingText = document.getElementById('loading-text');
    const messages = [
        'Analyzing your notes and creating quiz...',
        'Processing text chunks...',
        'Generating intelligent questions...',
        'Creating answer options...',
        'Finalizing your quiz...',
        'Almost ready...'
    ];
    
    let messageIndex = 0;
    
    return setInterval(() => {
        messageIndex = (messageIndex + 1) % messages.length;
        if (loadingText) {
            loadingText.textContent = messages[messageIndex];
        }
    }, 8000); // Change message every 8 seconds
}

// Start the quiz
function startQuiz() {
    currentQuestionIndex = 0;
    userAnswers = [];
    score = 0;
    
    notesSection.classList.add('hidden');
    quizSection.classList.remove('hidden');
    
    showQuestion();
}

// Display current question
function showQuestion() {
    const question = currentQuiz[currentQuestionIndex];
    
    questionText.textContent = question.question;
    questionCounter.textContent = `Question ${currentQuestionIndex + 1} of ${currentQuiz.length}`;
    
    // Update progress bar
    const progressPercent = ((currentQuestionIndex + 1) / currentQuiz.length) * 100;
    progress.style.width = progressPercent + '%';
    
    // Clear previous options
    optionsContainer.innerHTML = '';
    
    // Create option buttons
    question.options.forEach((option, index) => {
        const button = document.createElement('button');
        button.className = 'option';
        button.textContent = option;
        button.addEventListener('click', () => selectOption(index, button));
        optionsContainer.appendChild(button);
    });
    
    nextBtn.disabled = true;
}

// Handle option selection
function selectOption(selectedIndex, selectedButton) {
    // Remove previous selections
    document.querySelectorAll('.option').forEach(btn => {
        btn.classList.remove('selected');
    });
    
    // Mark current selection
    selectedButton.classList.add('selected');
    
    // Store answer
    userAnswers[currentQuestionIndex] = selectedIndex;
    
    // Enable next button
    nextBtn.disabled = false;
}

// Move to next question
function nextQuestion() {
    currentQuestionIndex++;
    
    if (currentQuestionIndex < currentQuiz.length) {
        showQuestion();
    } else {
        showResults();
    }
}

// Calculate and show results
function showResults() {
    // Calculate score
    score = 0;
    for (let i = 0; i < currentQuiz.length; i++) {
        if (userAnswers[i] === currentQuiz[i].correct) {
            score++;
        }
    }
    
    const percentage = Math.round((score / currentQuiz.length) * 100);
    
    // Update UI
    quizSection.classList.add('hidden');
    resultsSection.classList.remove('hidden');
    
    scorePercentage.textContent = percentage + '%';
    scoreText.textContent = `You scored ${score} out of ${currentQuiz.length}`;
    
    // Show breakdown
    resultsBreakdown.innerHTML = '';
    currentQuiz.forEach((question, index) => {
        const isCorrect = userAnswers[index] === question.correct;
        const resultItem = document.createElement('div');
        resultItem.className = `result-item ${isCorrect ? 'correct' : 'incorrect'}`;
        
        const userAnswer = question.options[userAnswers[index]] || 'No answer';
        const correctAnswer = question.options[question.correct];
        
        resultItem.innerHTML = `
            <strong>Q${index + 1}:</strong> ${question.question}<br>
            <strong>Your answer:</strong> ${userAnswer}<br>
            <strong>Correct answer:</strong> ${correctAnswer}
        `;
        
        resultsBreakdown.appendChild(resultItem);
    });
}

// Restart quiz
function restartQuiz() {
    resultsSection.classList.add('hidden');
    notesSection.classList.remove('hidden');
    notesInput.value = '';
    notesInput.focus();
}