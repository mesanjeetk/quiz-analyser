// OMR Quiz System JavaScript
class OMRQuizSystem {
    constructor() {
        this.state = {
            questionCount: 0,
            userAnswers: [],
            answerKey: [],
            originalAnswers: [], // Track first selections
            editHistory: [], // Track which questions were changed
            startTime: null,
            endTime: null,
            currentScreen: 'setup'
        };
        
        this.timer = null;
        this.initializeEventListeners();
    }
    
    initializeEventListeners() {
        // Setup screen
        document.getElementById('startQuizBtn').addEventListener('click', () => this.startQuiz());
        document.getElementById('questionCount').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.startQuiz();
        });
        
        // Quiz screen
        document.getElementById('submitQuizBtn').addEventListener('click', () => this.submitQuiz());
        
        // Answer key screen
        document.getElementById('submitAnswerKeyBtn').addEventListener('click', () => this.submitAnswerKey());
        
        // Results screen
        document.getElementById('restartBtn').addEventListener('click', () => this.restartQuiz());
        document.getElementById('exportBtn').addEventListener('click', () => this.exportResults());
        
        // Keyboard navigation
        document.addEventListener('keydown', (e) => this.handleKeyboardNavigation(e));
    }
    
    startQuiz() {
        const questionCountInput = document.getElementById('questionCount');
        const errorDiv = document.getElementById('questionCountError');
        const count = parseInt(questionCountInput.value);
        
        // Validation
        if (!count || count < 1 || count > 180) {
            this.showError(errorDiv, 'Please enter a valid number between 1 and 180');
            return;
        }
        
        this.hideError(errorDiv);
        this.state.questionCount = count;
        
        // Initialize arrays
        this.state.userAnswers = new Array(count).fill(null);
        this.state.originalAnswers = new Array(count).fill(null);
        this.state.editHistory = new Array(count).fill(false);
        
        this.generateQuizInterface();
        this.showScreen('quiz');
        this.startTimer();
    }
    
    generateQuizInterface() {
        const grid = document.getElementById('questionGrid');
        grid.innerHTML = '';
        
        for (let i = 1; i <= this.state.questionCount; i++) {
            const questionRow = this.createQuestionRow(i, 'quiz');
            grid.appendChild(questionRow);
        }
        
        this.updateProgress();
    }
    
    createQuestionRow(questionNum, type = 'quiz') {
        const row = document.createElement('div');
        row.className = 'question-row';
        row.innerHTML = `
            <div class="question-number">Q${questionNum}</div>
            <div class="options-container">
                ${[1, 2, 3, 4].map(option => `
                    <label class="option-bubble" data-question="${questionNum}" data-option="${option}">
                        <input type="radio" name="${type}_q${questionNum}" value="${option}">
                        ${option}
                    </label>
                `).join('')}
            </div>
        `;
        
        // Add event listeners to bubbles
        const bubbles = row.querySelectorAll('.option-bubble');
        bubbles.forEach(bubble => {
            bubble.addEventListener('click', () => this.handleBubbleClick(bubble, type));
        });
        
        return row;
    }
    
    handleBubbleClick(bubble, type) {
        const questionNum = parseInt(bubble.dataset.question);
        const option = parseInt(bubble.dataset.option);
        const input = bubble.querySelector('input');
        
        if (type === 'quiz') {
            // Track original answer and changes
            if (this.state.originalAnswers[questionNum - 1] === null) {
                this.state.originalAnswers[questionNum - 1] = option;
            } else if (this.state.originalAnswers[questionNum - 1] !== option) {
                this.state.editHistory[questionNum - 1] = true;
            }
            
            this.state.userAnswers[questionNum - 1] = option;
            this.updateProgress();
        } else if (type === 'answerKey') {
            this.state.answerKey[questionNum - 1] = option;
        }
        
        // Update visual state
        input.checked = true;
        this.updateQuestionRowVisuals(questionNum, type);
        
        // Play selection sound (optional)
        this.playSelectionSound();
    }
    
    updateQuestionRowVisuals(questionNum, type) {
        const prefix = type === 'quiz' ? 'questionGrid' : 'answerKeyGrid';
        const row = document.querySelector(`#${prefix} .question-row:nth-child(${questionNum})`);
        const bubbles = row.querySelectorAll('.option-bubble');
        
        bubbles.forEach(bubble => {
            bubble.classList.remove('selected');
            const input = bubble.querySelector('input');
            if (input.checked) {
                bubble.classList.add('selected');
            }
        });
    }
    
    updateProgress() {
        const answered = this.state.userAnswers.filter(answer => answer !== null).length;
        document.getElementById('progressDisplay').textContent = `${answered}/${this.state.questionCount}`;
    }
    
    startTimer() {
        this.state.startTime = new Date();
        this.timer = setInterval(() => {
            const elapsed = new Date() - this.state.startTime;
            document.getElementById('timerDisplay').textContent = this.formatTime(elapsed);
        }, 1000);
    }
    
    stopTimer() {
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
        this.state.endTime = new Date();
    }
    
    formatTime(milliseconds) {
        const total = Math.floor(milliseconds / 1000);
        const hours = Math.floor(total / 3600);
        const minutes = Math.floor((total % 3600) / 60);
        const seconds = total % 60;
        
        return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    
    submitQuiz() {
        this.stopTimer();
        this.generateAnswerKeyInterface();
        this.showScreen('answerKey');
    }
    
    generateAnswerKeyInterface() {
        const grid = document.getElementById('answerKeyGrid');
        grid.innerHTML = '';
        
        for (let i = 1; i <= this.state.questionCount; i++) {
            const questionRow = this.createQuestionRow(i, 'answerKey');
            grid.appendChild(questionRow);
        }
    }
    
    submitAnswerKey() {
        // Validate answer key is complete
        const incompleteAnswers = this.state.answerKey.filter(answer => answer === null || answer === undefined).length;
        
        if (incompleteAnswers > 0) {
            alert('Please fill in all answers in the answer key before submitting.');
            return;
        }
        
        this.showScreen('loading');
        
        // Simulate processing time
        setTimeout(() => {
            this.calculateResults();
            this.displayResults();
            this.showScreen('results');
        }, 1500);
    }
    
    calculateResults() {
        const results = {
            correct: 0,
            wrong: 0,
            skipped: 0,
            edited: 0,
            totalScore: 0,
            maxScore: this.state.questionCount * 4,
            questions: []
        };
        
        for (let i = 0; i < this.state.questionCount; i++) {
            const userAnswer = this.state.userAnswers[i];
            const correctAnswer = this.state.answerKey[i];
            const wasEdited = this.state.editHistory[i];
            
            let status = 'skipped';
            let points = 0;
            
            if (userAnswer === null) {
                results.skipped++;
                points = 0;
                status = 'skipped';
            } else if (userAnswer === correctAnswer) {
                results.correct++;
                points = 4;
                status = wasEdited ? 'correct-edited' : 'correct';
                if (wasEdited) results.edited++;
            } else {
                results.wrong++;
                points = -1;
                status = 'wrong';
            }
            
            results.totalScore += points;
            results.questions.push({
                questionNum: i + 1,
                userAnswer,
                correctAnswer,
                status,
                points,
                wasEdited
            });
        }
        
        this.state.results = results;
    }
    
    displayResults() {
        const results = this.state.results;
        const timeTaken = this.state.endTime - this.state.startTime;
        const percentage = Math.round((Math.max(0, results.totalScore) / results.maxScore) * 100);
        
        // Update score display
        document.getElementById('totalScore').textContent = results.totalScore;
        document.getElementById('maxScore').textContent = results.maxScore;
        document.getElementById('percentage').textContent = `${percentage}%`;
        document.getElementById('finalTime').textContent = this.formatTime(timeTaken);
        
        // Update stats
        document.getElementById('correctCount').textContent = results.correct;
        document.getElementById('wrongCount').textContent = results.wrong;
        document.getElementById('skippedCount').textContent = results.skipped;
        document.getElementById('editedCount').textContent = results.edited;
        
        // Generate analysis
        this.generateAnalysis();
    }
    
    generateAnalysis() {
        const grid = document.getElementById('analysisGrid');
        grid.innerHTML = '';
        
        this.state.results.questions.forEach(question => {
            const row = document.createElement('div');
            row.className = 'analysis-row';
            
            row.innerHTML = `
                <div class="analysis-question">Q${question.questionNum}</div>
                <div class="analysis-options">
                    ${[1, 2, 3, 4].map(option => {
                        let classes = ['option-bubble'];
                        
                        // Determine bubble styling
                        if (option === question.correctAnswer) {
                            classes.push('correct');
                        }
                        if (option === question.userAnswer && question.userAnswer !== question.correctAnswer) {
                            classes.push('wrong');
                        }
                        if (option === question.userAnswer && question.userAnswer === question.correctAnswer && question.wasEdited) {
                            classes = ['option-bubble', 'correct-edited'];
                        }
                        if (question.userAnswer === null && option === question.correctAnswer) {
                            classes.push('correct');
                        }
                        
                        return ` < div class = "${classes.join(' ')}" > $ { option }
            </div>
            `;
                    }).join('')}
                </div>
                <div class="analysis-status ${question.status}">
                    ${this.getStatusText(question.status, question.points)}
                </div>
            `;
            
            grid.appendChild(row);
        });
    }
    
    getStatusText(status, points) {
        switch (status) {
            case 'correct':
                return `Correct (+${points})`;
            case 'correct-edited':
                return `Correct - Edited (+${points})`;
            case 'wrong':
                return `Wrong (${points})`;
            case 'skipped':
                return 'Skipped (0)';
            default:
                return 'Unknown';
        }
    }
    
    exportResults() {
        const results = this.state.results;
        const timeTaken = this.formatTime(this.state.endTime - this.state.startTime);
        const percentage = Math.round((Math.max(0, results.totalScore) / results.maxScore) * 100);
        
        let exportText = `OMR QUIZ RESULTS\n`;
        exportText += `================\n\n`;
        exportText += `Date: ${new Date().toLocaleDateString()}\n`;
        exportText += `Time Taken: ${timeTaken}\n`;
        exportText += `Total Score: ${results.totalScore}/${results.maxScore} (${percentage}%)\n\n`;
        
        exportText += `SUMMARY:\n`;
        exportText += `- Correct: ${results.correct}\n`;
        exportText += `- Wrong: ${results.wrong}\n`;
        exportText += `- Skipped: ${results.skipped}\n`;
        exportText += `- Edited: ${results.edited}\n\n`;
        
        exportText += `QUESTION ANALYSIS:\n`;
        exportText += `==================\n`;
        
        results.questions.forEach(q => {
            exportText += `Q${q.questionNum}: User=${q.userAnswer || 'Skipped'}, Correct=${q.correctAnswer}, `;
            exportText += `Status=${this.getStatusText(q.status, q.points)}\n`;
        });
        
        // Download as text file
        const blob = new Blob([exportText], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `quiz-results-${new Date().toISOString().split('T')[0]}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }
    
    restartQuiz() {
        // Reset state
        this.state = {
            questionCount: 0,
            userAnswers: [],
            answerKey: [],
            originalAnswers: [],
            editHistory: [],
            startTime: null,
            endTime: null,
            currentScreen: 'setup'
        };
        
        // Clear form
        document.getElementById('questionCount').value = '';
        
        // Show setup screen
        this.showScreen('setup');
    }
    
    handleKeyboardNavigation(e) {
        if (this.state.currentScreen !== 'quiz') return;
        
        // Handle number keys for quick selection
        if (e.key >= '1' && e.key <= '4') {
            const focusedElement = document.activeElement;
            if (focusedElement && focusedElement.closest('.question-row')) {
                const questionRow = focusedElement.closest('.question-row');
                const questionNum = parseInt(questionRow.querySelector('.question-number').textContent.replace('Q', ''));
                const optionNum = parseInt(e.key);
                const bubble = questionRow.querySelector(`[data-option="${optionNum}"]`);
                if (bubble) {
                    bubble.click();
                    e.preventDefault();
                }
            }
        }
    }
    
    playSelectionSound() {
        // Optional: Add sound feedback
        // You can implement Web Audio API sound here
    }
    
    showScreen(screenName) {
        // Hide all screens
        document.querySelectorAll('.screen').forEach(screen => {
            screen.classList.remove('active');
            screen.classList.add('hidden');
        });
        
        // Show target screen
        const targetScreen = document.getElementById(screenName + 'Screen');
        if (targetScreen) {
            targetScreen.classList.remove('hidden');
            targetScreen.classList.add('active');
            this.state.currentScreen = screenName;
        }
    }
    
    showError(element, message) {
        element.textContent = message;
        element.classList.remove('hidden');
    }
    
    hideError(element) {
        element.textContent = '';
        element.classList.add('hidden');
    }
}

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    new OMRQuizSystem();
});

// Service Worker for offline functionality (optional)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').catch(() => {
            // Service worker registration failed, but app still works
        });
    });
}