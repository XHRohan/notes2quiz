// Global variables
let currentMode = 'solo';
let roomCode = '';
let currentQuiz = [];
let currentQuestionIndex = 0;
let userAnswers = [];
let score = 0;

// Get elements from the page
const notesInput = document.getElementById('notes-input');
const createQuizBtn = document.getElementById('create-quiz-btn');
const loading = document.getElementById('loading');
const loadingText = document.getElementById('loading-text');

// Mode selection elements
const soloModeBtn = document.getElementById('solo-mode-btn');
const battleModeBtn = document.getElementById('battle-mode-btn');

// Section elements
const notesSection = document.getElementById('notes-section');
const roomSection = document.getElementById('room-section');
const joinSection = document.getElementById('join-section');
const soloQuizSection = document.getElementById('solo-quiz-section');
const soloResultsSection = document.getElementById('solo-results-section');

// Battle room elements
const roomCodeDisplay = document.getElementById('room-code-display');
const roomLinkInput = document.getElementById('room-link-input');
const copyLinkBtn = document.getElementById('copy-link-btn');
const joinOwnRoomBtn = document.getElementById('join-own-room-btn');
const roomCodeInput = document.getElementById('room-code-input');
const joinRoomBtn = document.getElementById('join-room-btn');

// Solo quiz elements
const soloQuestionCounter = document.getElementById('solo-question-counter');
const soloProgress = document.getElementById('solo-progress');
const soloQuestionText = document.getElementById('solo-question-text');
const soloOptionsContainer = document.getElementById('solo-options-container');
const soloNextBtn = document.getElementById('solo-next-btn');

// Solo results elements
const soloScorePercentage = document.getElementById('solo-score-percentage');
const soloScoreText = document.getElementById('solo-score-text');
const soloResultsBreakdown = document.getElementById('solo-results-breakdown');
const soloRestartBtn = document.getElementById('solo-restart-btn');

// Event listeners
soloModeBtn.addEventListener('click', () => selectMode('solo'));
battleModeBtn.addEventListener('click', () => selectMode('battle'));
createQuizBtn.addEventListener('click', createQuiz);
soloNextBtn.addEventListener('click', nextSoloQuestion);
soloRestartBtn.addEventListener('click', restartQuiz);

// Battle room event listeners (if elements exist)
if (copyLinkBtn) copyLinkBtn.addEventListener('click', copyRoomLink);
if (joinOwnRoomBtn) joinOwnRoomBtn.addEventListener('click', joinOwnRoom);
if (joinRoomBtn) joinRoomBtn.addEventListener('click', joinRoom);
if (roomCodeInput) {
    roomCodeInput.addEventListener('input', function() {
        this.value = this.value.toUpperCase();
    });
}

// Select quiz mode
function selectMode(mode) {
    currentMode = mode;
    
    // Update button states
    soloModeBtn.classList.toggle('selected', mode === 'solo');
    battleModeBtn.classList.toggle('selected', mode === 'battle');
    
    // Update create button text
    if (mode === 'solo') {
        createQuizBtn.textContent = 'Start Solo Quiz';
    } else {
        createQuizBtn.textContent = 'Create Battle Room';
    }
}

// Create quiz (solo or battle)
async function createQuiz() {
    const notes = notesInput.value.trim();
    
    if (!notes) {
        alert('Please enter some notes first!');
        return;
    }
    
    if (notes.length < 50) {
        alert('Please provide more detailed notes (at least 50 characters)!');
        return;
    }
    
    if (currentMode === 'solo') {
        await createSoloQuiz(notes);
    } else {
        await createBattleRoom(notes);
    }
}

// Create solo quiz
async function createSoloQuiz(notes) {
    showLoading(true, 'solo');
    
    try {
        const response = await fetch('/generate-quiz', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ notes: notes })
        });
        
        const data = await response.json();
        
        if (data.error) {
            alert('Error: ' + data.error);
            return;
        }
        
        // Start solo quiz
        currentQuiz = data.questions;
        startSoloQuiz();
        
    } catch (error) {
        console.error('Error:', error);
        alert('Something went wrong. Please try again.');
    } finally {
        showLoading(false);
    }
}

// Create battle room
async function createBattleRoom(notes) {
    showLoading(true, 'battle');
    
    try {
        const response = await fetch('/create-room', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ notes: notes })
        });
        
        const data = await response.json();
        
        if (data.error) {
            alert('Error: ' + data.error);
            return;
        }
        
        // Room created successfully
        roomCode = data.room_code;
        showRoomCreated();
        
    } catch (error) {
        console.error('Error:', error);
        alert('Something went wrong. Please try again.');
    } finally {
        showLoading(false);
    }
}

// Show loading spinner
function showLoading(show, mode = 'solo') {
    if (show) {
        loading.classList.remove('hidden');
        createQuizBtn.disabled = true;
        
        // Update loading messages based on mode
        const soloMessages = [
            'Creating your quiz...',
            'Asking AI to make questions...',
            'Almost ready...'
        ];
        
        const battleMessages = [
            'Creating your quiz battle...',
            'Asking AI to make questions...',
            'Setting up your battle room...',
            'Almost ready...'
        ];
        
        const messages = mode === 'solo' ? soloMessages : battleMessages;
        
        let messageIndex = 0;
        const interval = setInterval(() => {
            messageIndex = (messageIndex + 1) % messages.length;
            loadingText.textContent = messages[messageIndex];
        }, 3000);
        
        // Store interval to clear it later
        loading.dataset.interval = interval;
        
    } else {
        loading.classList.add('hidden');
        createQuizBtn.disabled = false;
        
        // Clear the message interval
        if (loading.dataset.interval) {
            clearInterval(loading.dataset.interval);
        }
    }
}

// Start solo quiz
function startSoloQuiz() {
    currentQuestionIndex = 0;
    userAnswers = [];
    score = 0;
    
    notesSection.classList.add('hidden');
    soloQuizSection.classList.remove('hidden');
    
    showSoloQuestion();
}

// Show current solo question
function showSoloQuestion() {
    if (currentQuestionIndex >= currentQuiz.length) {
        showSoloResults();
        return;
    }
    
    const question = currentQuiz[currentQuestionIndex];
    
    soloQuestionText.textContent = question.question;
    soloQuestionCounter.textContent = `Question ${currentQuestionIndex + 1} of ${currentQuiz.length}`;
    
    // Update progress bar
    const progressPercent = ((currentQuestionIndex + 1) / currentQuiz.length) * 100;
    soloProgress.style.width = progressPercent + '%';
    
    // Clear previous options
    soloOptionsContainer.innerHTML = '';
    
    // Create option buttons
    question.options.forEach((option, index) => {
        const button = document.createElement('button');
        button.className = 'option';
        button.textContent = option;
        button.addEventListener('click', () => selectSoloOption(index, button));
        soloOptionsContainer.appendChild(button);
    });
    
    soloNextBtn.disabled = true;
}

// Handle solo option selection
function selectSoloOption(selectedIndex, selectedButton) {
    // Remove previous selections
    document.querySelectorAll('#solo-options-container .option').forEach(btn => {
        btn.classList.remove('selected');
    });
    
    // Mark current selection
    selectedButton.classList.add('selected');
    
    // Store answer
    userAnswers[currentQuestionIndex] = selectedIndex;
    
    // Enable next button
    soloNextBtn.disabled = false;
}

// Move to next solo question
function nextSoloQuestion() {
    currentQuestionIndex++;
    showSoloQuestion();
}

// Show solo results
function showSoloResults() {
    // Calculate score
    score = 0;
    for (let i = 0; i < currentQuiz.length; i++) {
        if (userAnswers[i] === currentQuiz[i].correct) {
            score++;
        }
    }
    
    const percentage = Math.round((score / currentQuiz.length) * 100);
    
    // Update UI
    soloQuizSection.classList.add('hidden');
    soloResultsSection.classList.remove('hidden');
    
    soloScorePercentage.textContent = percentage + '%';
    soloScoreText.textContent = `You scored ${score} out of ${currentQuiz.length}`;
    
    // Show breakdown
    soloResultsBreakdown.innerHTML = '';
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
        
        soloResultsBreakdown.appendChild(resultItem);
    });
}

// Restart quiz
function restartQuiz() {
    soloResultsSection.classList.add('hidden');
    notesSection.classList.remove('hidden');
    notesInput.value = '';
    notesInput.focus();
}

// Show room created section
function showRoomCreated() {
    notesSection.classList.add('hidden');
    roomSection.classList.remove('hidden');
    
    roomCodeDisplay.textContent = roomCode;
    roomLinkInput.value = window.location.origin + '/room/' + roomCode;
}

// Copy room link to clipboard
function copyRoomLink() {
    roomLinkInput.select();
    document.execCommand('copy');
    
    copyLinkBtn.textContent = 'Copied!';
    setTimeout(() => {
        copyLinkBtn.textContent = 'Copy Link';
    }, 2000);
}

// Join your own room
function joinOwnRoom() {
    window.location.href = '/room/' + roomCode;
}

// Join someone else's room
function joinRoom() {
    const code = roomCodeInput.value.trim().toUpperCase();
    
    if (!code) {
        alert('Please enter a room code!');
        return;
    }
    
    if (code.length !== 6) {
        alert('Room code should be 6 characters!');
        return;
    }
    
    window.location.href = '/room/' + code;
}

// Make room code input uppercase automatically
roomCodeInput.addEventListener('input', function() {
    this.value = this.value.toUpperCase();
});