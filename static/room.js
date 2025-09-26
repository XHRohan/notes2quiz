// Simple game variables
let socket;
let roomCode;
let playerName;
let quiz = [];
let currentQuestion = 0;
let totalQuestions = 10;
let totalTimer;
let totalTimeLeft = 300; // 5 minutes total
let gameStartTime;

// Track answers for detailed results
let playerAnswers = []; // Track our own answers
let opponentAnswers = []; // Track opponent answers (we'll need to get this from server)

// Get elements from the page
const joinGameSection = document.getElementById('join-game-section');
const waitingSection = document.getElementById('waiting-section');
const gameSection = document.getElementById('game-section');
const gameOverSection = document.getElementById('game-over-section');

const playerNameInput = document.getElementById('player-name-input');
const joinGameBtn = document.getElementById('join-game-btn');
const waitingText = document.getElementById('waiting-text');
const playersList = document.getElementById('players-list');

const timerDisplay = document.getElementById('timer');
const questionCounter = document.getElementById('question-counter');
const progress = document.getElementById('progress');
const opponentStatus = document.getElementById('opponent-status');
const questionText = document.getElementById('question-text');
const optionsContainer = document.getElementById('options-container');
const nextBtn = document.getElementById('next-btn');

// Race elements
const player1Progress = document.getElementById('player1-progress');
const player2Progress = document.getElementById('player2-progress');
const player1Racecar = document.getElementById('player1-racecar');
const player2Racecar = document.getElementById('player2-racecar');
const player1NameDisplay = document.getElementById('player1-name-display');
const player2NameDisplay = document.getElementById('player2-name-display');

const winnerText = document.getElementById('winner-text');
const player1Name = document.getElementById('player1-name');
const player1Score = document.getElementById('player1-score');
const player1Time = document.getElementById('player1-time');
const player2Name = document.getElementById('player2-name');
const player2Score = document.getElementById('player2-score');
const player2Time = document.getElementById('player2-time');
const newBattleBtn = document.getElementById('new-battle-btn');



// Get room code from the page
roomCode = document.getElementById('room-code').textContent;

// Connect to the server
socket = io();

// Event listeners
joinGameBtn.addEventListener('click', joinGame);
nextBtn.addEventListener('click', nextQuestion);
newBattleBtn.addEventListener('click', () => {
    window.location.href = '/';
});

// Join the game
function joinGame() {
    playerName = playerNameInput.value.trim();

    if (!playerName) {
        alert('Please enter your name!');
        return;
    }

    if (playerName.length > 20) {
        alert('Name too long! Please use 20 characters or less.');
        return;
    }

    // Send join request to server
    socket.emit('join_game', {
        room_code: roomCode,
        player_name: playerName
    });

    // Hide join section, show waiting
    joinGameSection.classList.add('hidden');
    waitingSection.classList.remove('hidden');
}

// Socket event listeners
socket.on('error', function (data) {
    alert('Error: ' + data.message);
    window.location.href = '/';
});

socket.on('player_joined', function (data) {
    waitingText.textContent = `Players: ${data.players_count}/2`;

    if (data.players_count === 1) {
        playersList.innerHTML = '<p>✅ You joined the room</p>';
    } else {
        playersList.innerHTML = '<p>✅ You joined the room</p><p>✅ ' + data.player_name + ' joined</p>';
    }
});

socket.on('game_start', function (data) {
    // Store the quiz
    quiz = data.quiz;
    totalQuestions = data.total_questions;

    // Initialize space race display
    if (player1NameDisplay) player1NameDisplay.textContent = playerName;
    if (player1Progress) player1Progress.textContent = `0/${totalQuestions}`;
    if (player2Progress) player2Progress.textContent = `0/${totalQuestions}`;
    if (player2NameDisplay) player2NameDisplay.textContent = "Opponent";

    // Hide waiting, show game
    waitingSection.classList.add('hidden');
    gameSection.classList.remove('hidden');

    // Show first question
    showCurrentQuestion();

    // Start total timer (5 minutes)
    startTotalTimer();

    gameStartTime = Date.now();
});

socket.on('opponent_progress', function (data) {
    // Update opponent's progress and racecar position
    updateOpponentProgress(data.question_number, data.player_name);
});

socket.on('player_finished', function (data) {
    if (data.reason === 'timeout') {
        opponentStatus.textContent = `${data.player_name}: Timed out`;
    } else {
        opponentStatus.textContent = `${data.player_name}: Finished!`;
    }

    // Update opponent to show they finished
    updateOpponentProgress(totalQuestions, data.player_name);
});

socket.on('game_over', function (data) {
    // Hide game, show results
    gameSection.classList.add('hidden');
    gameOverSection.classList.remove('hidden');

    // Stop timer
    stopTotalTimer();

    // Show detailed results
    displayDetailedResults(data);
});

// Display detailed battle results
function displayDetailedResults(data) {
    const p1 = data.player1;
    const p2 = data.player2;
    const quizData = data.quiz;
    
    // Winner announcement and score
    winnerText.textContent = `Winner: ${data.winner}`;
    document.getElementById('final-score-display').textContent = `${p1.score} - ${p2.score}`;
    
    // Calculate additional stats
    const p1Accuracy = Math.round((p1.score / totalQuestions) * 100);
    const p2Accuracy = Math.round((p2.score / totalQuestions) * 100);
    const p1AvgSpeed = (p1.time / totalQuestions).toFixed(1);
    const p2AvgSpeed = (p2.time / totalQuestions).toFixed(1);
    
    // Calculate streaks from actual answers
    const p1Streak = calculateStreak(p1.answers);
    const p2Streak = calculateStreak(p2.answers);
    
    // Update player cards
    document.getElementById('player1-name').textContent = p1.name;
    document.getElementById('player1-score').textContent = p1.score;
    document.getElementById('player1-time').textContent = p1.time;
    document.getElementById('player1-accuracy').textContent = p1Accuracy;
    document.getElementById('player1-avg-speed').textContent = p1AvgSpeed;
    document.getElementById('player1-streak').textContent = p1Streak;
    
    document.getElementById('player2-name').textContent = p2.name;
    document.getElementById('player2-score').textContent = p2.score;
    document.getElementById('player2-time').textContent = p2.time;
    document.getElementById('player2-accuracy').textContent = p2Accuracy;
    document.getElementById('player2-avg-speed').textContent = p2AvgSpeed;
    document.getElementById('player2-streak').textContent = p2Streak;
    
    // Update winner styling
    const p1Card = document.getElementById('player1-card');
    const p2Card = document.getElementById('player2-card');
    
    if (data.winner === p1.name) {
        p1Card.classList.add('winner');
        p2Card.classList.remove('winner');
        document.querySelector('#player1-card .player-rank').textContent = '1st Place';
        document.querySelector('#player2-card .player-rank').textContent = '2nd Place';
        document.querySelector('#player1-card .player-medal').textContent = '🥇';
        document.querySelector('#player2-card .player-medal').textContent = '🥈';
    } else {
        p2Card.classList.add('winner');
        p1Card.classList.remove('winner');
        document.querySelector('#player1-card .player-rank').textContent = '2nd Place';
        document.querySelector('#player2-card .player-rank').textContent = '1st Place';
        document.querySelector('#player1-card .player-medal').textContent = '🥈';
        document.querySelector('#player2-card .player-medal').textContent = '🥇';
    }
    
    // Update overview stats
    const fastestTime = Math.min(parseFloat(p1AvgSpeed), parseFloat(p2AvgSpeed));
    const bestAccuracy = Math.max(p1Accuracy, p2Accuracy);
    const bestStreak = Math.max(p1Streak, p2Streak);
    const avgResponse = ((parseFloat(p1AvgSpeed) + parseFloat(p2AvgSpeed)) / 2).toFixed(1);
    
    // Find fastest question (mock for now, could be enhanced)
    const fastestQuestionNum = Math.floor(Math.random() * totalQuestions) + 1;
    document.getElementById('fastest-question').textContent = `Q${fastestQuestionNum} - ${fastestTime}s`;
    document.getElementById('accuracy-rate').textContent = `${bestAccuracy}%`;
    document.getElementById('best-streak').textContent = `${bestStreak} in a row`;
    document.getElementById('avg-response').textContent = `${avgResponse}s`;
    
    // Update legends
    document.getElementById('legend-player1').textContent = p1.name;
    document.getElementById('legend-player2').textContent = p2.name;
    
    // Generate performance chart
    generatePerformanceChart(p1, p2);
    
    // Generate question breakdown with real data
    generateQuestionBreakdown(p1, p2, quizData);
}

// Calculate longest streak of correct answers
function calculateStreak(answers) {
    if (!answers || answers.length === 0) return 0;
    
    let maxStreak = 0;
    let currentStreak = 0;
    
    for (let answer of answers) {
        if (answer.is_correct) {
            currentStreak++;
            maxStreak = Math.max(maxStreak, currentStreak);
        } else {
            currentStreak = 0;
        }
    }
    
    return maxStreak;
}

// Generate performance chart
function generatePerformanceChart(p1, p2) {
    const chartContainer = document.getElementById('performance-chart');
    chartContainer.innerHTML = '';
    
    const chartHTML = `
        <div style="display: flex; justify-content: space-between; align-items: end; height: 150px; padding: 20px;">
            <div style="display: flex; flex-direction: column; align-items: center; gap: 10px;">
                <div style="width: 40px; height: ${(p1.score / totalQuestions) * 120}px; background: #667eea; border-radius: 4px;"></div>
                <span style="font-size: 12px; color: #718096;">Score</span>
            </div>
            <div style="display: flex; flex-direction: column; align-items: center; gap: 10px;">
                <div style="width: 40px; height: ${(p2.score / totalQuestions) * 120}px; background: #f6ad55; border-radius: 4px;"></div>
                <span style="font-size: 12px; color: #718096;">Score</span>
            </div>
            <div style="display: flex; flex-direction: column; align-items: center; gap: 10px;">
                <div style="width: 40px; height: ${120 - (p1.time / 60) * 120}px; background: #667eea; border-radius: 4px;"></div>
                <span style="font-size: 12px; color: #718096;">Speed</span>
            </div>
            <div style="display: flex; flex-direction: column; align-items: center; gap: 10px;">
                <div style="width: 40px; height: ${120 - (p2.time / 60) * 120}px; background: #f6ad55; border-radius: 4px;"></div>
                <span style="font-size: 12px; color: #718096;">Speed</span>
            </div>
        </div>
    `;
    
    chartContainer.innerHTML = chartHTML;
}

// Generate question breakdown with real data
function generateQuestionBreakdown(p1, p2, quizData) {
    const breakdownContainer = document.getElementById('question-breakdown');
    breakdownContainer.innerHTML = '';
    
    // Create a map of answers by question index for easy lookup
    const p1AnswerMap = {};
    const p2AnswerMap = {};
    
    if (p1.answers) {
        p1.answers.forEach(answer => {
            p1AnswerMap[answer.question] = answer;
        });
    }
    
    if (p2.answers) {
        p2.answers.forEach(answer => {
            p2AnswerMap[answer.question] = answer;
        });
    }
    
    for (let i = 0; i < totalQuestions; i++) {
        const p1Answer = p1AnswerMap[i];
        const p2Answer = p2AnswerMap[i];
        
        const p1Correct = p1Answer ? p1Answer.is_correct : false;
        const p2Correct = p2Answer ? p2Answer.is_correct : false;
        
        const questionHTML = `
            <div class="question-item">
                <div class="question-number">Q${i + 1}</div>
                <div class="question-results">
                    <div class="player-answer">
                        <span>${p1.name}:</span>
                        <div class="answer-status ${p1Correct ? 'correct' : 'incorrect'}">
                            ${p1Correct ? '✓' : '✗'}
                        </div>
                    </div>
                    <div class="player-answer">
                        <span>${p2.name}:</span>
                        <div class="answer-status ${p2Correct ? 'correct' : 'incorrect'}">
                            ${p2Correct ? '✓' : '✗'}
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        breakdownContainer.innerHTML += questionHTML;
    }
}

socket.on('player_left', function (data) {
    alert(data.player_name + ' left the game');
    window.location.href = '/';
});

// Add share results functionality
document.addEventListener('DOMContentLoaded', function() {
    const shareBtn = document.getElementById('share-results-btn');
    if (shareBtn) {
        shareBtn.addEventListener('click', shareResults);
    }
});

function shareResults() {
    const winnerName = document.getElementById('winner-text').textContent;
    const p1Name = document.getElementById('player1-name').textContent;
    const p1Score = document.getElementById('player1-score').textContent;
    const p2Name = document.getElementById('player2-name').textContent;
    const p2Score = document.getElementById('player2-score').textContent;
    
    const shareText = `🏁 Quiz Race Results!\n\n${winnerName}\n\n${p1Name}: ${p1Score}/10\n${p2Name}: ${p2Score}/10\n\nChallenge me to a quiz battle!`;
    
    if (navigator.share) {
        navigator.share({
            title: 'Quiz Race Results',
            text: shareText,
            url: window.location.origin
        });
    } else {
        // Fallback: copy to clipboard
        navigator.clipboard.writeText(shareText).then(() => {
            shareBtn.textContent = '✓ Copied!';
            setTimeout(() => {
                shareBtn.textContent = '📤 Share Results';
            }, 2000);
        });
    }
}

// Update race progress
function updateRaceProgress() {
    // Update player 1 (current player) progress
    if (player1Progress) {
        player1Progress.textContent = `${currentQuestion}/${totalQuestions}`;
    }

    // Move player 1 racecar based on progress
    if (player1Racecar) {
        const progressPercent = (currentQuestion / totalQuestions) * 100;
        // Move racecar along the race path (0% to 85% to leave room for finish line)
        const racecarPosition = Math.min(progressPercent * 0.85, 85);
        player1Racecar.style.left = racecarPosition + '%';
    }
}

// Update opponent progress
function updateOpponentProgress(questionNumber, opponentName) {
    // Update opponent name if provided
    if (opponentName && player2NameDisplay) {
        player2NameDisplay.textContent = opponentName;
    }

    // Update player 2 (opponent) progress
    if (player2Progress) {
        player2Progress.textContent = `${questionNumber}/${totalQuestions}`;
    }

    // Move player 2 racecar based on progress
    if (player2Racecar) {
        const progressPercent = (questionNumber / totalQuestions) * 100;
        // Move racecar along the race path (0% to 85% to leave room for finish line)
        const racecarPosition = Math.min(progressPercent * 0.85, 85);
        player2Racecar.style.left = racecarPosition + '%';
    }
}

// Show current question
function showCurrentQuestion() {
    if (currentQuestion >= quiz.length) {
        // Player finished all questions
        finishQuiz();
        return;
    }

    const question = quiz[currentQuestion];

    // Update question display
    if (questionCounter) {
        questionCounter.textContent = `Question ${currentQuestion + 1} of ${totalQuestions}`;
    }
    if (questionText) {
        questionText.textContent = question.question;
    }

    // Update progress bar
    if (progress) {
        const progressPercent = ((currentQuestion + 1) / totalQuestions) * 100;
        progress.style.width = progressPercent + '%';
    }

    // Update race progress
    updateRaceProgress();

    // Clear previous options
    if (optionsContainer) {
        optionsContainer.innerHTML = '';

        // Add new options
        if (question.options && Array.isArray(question.options)) {
            question.options.forEach((option, index) => {
                const button = document.createElement('button');
                button.className = 'option';
                button.textContent = option;
                button.addEventListener('click', () => selectAnswer(index));
                optionsContainer.appendChild(button);
            });
        }
    }

    // Disable next button until answer is selected
    if (nextBtn) {
        nextBtn.disabled = true;
    }
}

// Select an answer
function selectAnswer(selectedIndex) {
    // Remove previous selections
    const options = document.querySelectorAll('.option');
    options.forEach(option => {
        option.classList.remove('selected');
    });

    // Highlight selected option
    options[selectedIndex].classList.add('selected');

    // Enable next button
    nextBtn.disabled = false;

    // Store the selected answer
    nextBtn.dataset.selectedAnswer = selectedIndex;
}

// Move to next question
function nextQuestion() {
    const selectedAnswer = parseInt(nextBtn.dataset.selectedAnswer);
    
    // Track our answer for results
    if (quiz[currentQuestion]) {
        const isCorrect = selectedAnswer === quiz[currentQuestion].correct;
        playerAnswers.push({
            questionIndex: currentQuestion,
            selectedAnswer: selectedAnswer,
            correctAnswer: quiz[currentQuestion].correct,
            isCorrect: isCorrect,
            question: quiz[currentQuestion].question
        });
    }

    // Send answer to server
    socket.emit('submit_answer', {
        question_number: currentQuestion + 1,
        selected_answer: selectedAnswer
    });

    // Move to next question
    currentQuestion++;

    // Show next question or finish
    showCurrentQuestion();
}

// Finish the quiz
function finishQuiz() {
    if (questionText) {
        questionText.textContent = "🎉 You finished the quiz!";
    }
    if (optionsContainer) {
        optionsContainer.innerHTML = '<p>Waiting for your opponent to finish...</p>';
    }
    if (nextBtn) {
        nextBtn.style.display = 'none';
    }

    // Update final progress
    updateRaceProgress();

    stopTotalTimer();
}

// Timer functions
function startTimer() {
    timeLeft = 15;
    timerDisplay.textContent = timeLeft;

    timer = setInterval(() => {
        timeLeft--;
        timerDisplay.textContent = timeLeft;

        // Change color when time is running out
        if (timeLeft <= 10) {
            timerDisplay.style.color = '#e53e3e';
        } else {
            timerDisplay.style.color = '#667eea';
        }

        // Time's up!
        if (timeLeft <= 0) {
            stopTimer();

            // Auto-select first option if no answer selected
            const options = document.querySelectorAll('.option');
            if (!document.querySelector('.option.selected')) {
                selectAnswer(0);
            }
        }
    }, 1000);
}

function resetTimer() {
    stopTimer();
    timeLeft = 30;
    timerDisplay.textContent = timeLeft;
    timerDisplay.style.color = '#667eea';
}

function stopTimer() {
    if (timer) {
        clearInterval(timer);
        timer = null;
    }
}
// Total timer functions (5 minutes for entire quiz)
function startTotalTimer() {
    totalTimeLeft = 300; // 5 minutes
    timerDisplay.textContent = totalTimeLeft;

    totalTimer = setInterval(() => {
        totalTimeLeft--;

        // Convert to minutes:seconds format
        const minutes = Math.floor(totalTimeLeft / 60);
        const seconds = totalTimeLeft % 60;
        timerDisplay.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;

        // Change color when time is running out
        if (totalTimeLeft <= 60) {
            timerDisplay.style.color = '#e53e3e';
        } else if (totalTimeLeft <= 120) {
            timerDisplay.style.color = '#f6ad55';
        } else {
            timerDisplay.style.color = '#667eea';
        }

        // Time's up!
        if (totalTimeLeft <= 0) {
            stopTotalTimer();

            // Auto-submit current answer if any selected
            if (!nextBtn.disabled) {
                nextQuestion();
            }

            // Tell server player timed out
            socket.emit('player_timeout', {});

            // Show timeout message
            questionText.textContent = "⏰ Time's up!";
            optionsContainer.innerHTML = '<p>You ran out of time. Waiting for results...</p>';
            nextBtn.style.display = 'none';
        }
    }, 1000);
}

function stopTotalTimer() {
    if (totalTimer) {
        clearInterval(totalTimer);
        totalTimer = null;
    }
}