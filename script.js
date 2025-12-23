document.addEventListener('DOMContentLoaded', () => {
    const displayResult = document.getElementById('result');
    const displayExpression = document.getElementById('expression');
    const historyList = document.getElementById('history-list');
    const historyPanel = document.getElementById('history-panel');
    const historyBtn = document.getElementById('history-btn');
    const closeHistoryBtn = document.getElementById('close-history');
    const clearHistoryBtn = document.getElementById('clear-history');

    let currentInput = 'Calculate Here';
    let fullExpression = '';
    let shouldResetScreen = false;
    let isPlaceholder = true;
    let history = [];

    // --- Core Logic ---

    // Handle button clicks
    document.querySelectorAll('.btn').forEach(button => {
        button.addEventListener('click', () => {
            handleInput(button.dataset);
            animateButton(button);
        });
    });

    // Handle Keyboard Support
    window.addEventListener('keydown', (e) => {
        let key = e.key;
        if (key >= '0' && key <= '9') handleInput({ number: key });
        if (key === '.') handleInput({ number: '.' });
        if (key === '=' || key === 'Enter') handleInput({ action: 'calculate' });
        if (key === 'Backspace') handleInput({ action: 'delete' });
        if (key === 'Escape') handleInput({ action: 'all-clear' });
        if (key === '+' || key === '-' || key === '*' || key === '/') handleInput({ operator: key });
        if (key === '%') handleInput({ operator: '%' });
    });

    function handleInput(data) {
        if (data.number) appendNumber(data.number);
        if (data.operator) setOperation(data.operator);
        if (data.action) {
            switch (data.action) {
                case 'all-clear': clearAll(); break;
                case 'delete': deleteLast(); break;
                case 'calculate': calculate(); break;
                case 'negate': negate(); break;
            }
        }
    }

    function appendNumber(number) {
        if (shouldResetScreen || isPlaceholder) {
            currentInput = '';
            shouldResetScreen = false;
            isPlaceholder = false;
        }

        if (number === '.' && currentInput.includes('.')) return;
        if (currentInput === '0' && number !== '.') {
            currentInput = number;
        } else {
            currentInput += number;
        }
        updateDisplay();
    }

    function setOperation(operator) {
        if (currentInput === 'Error') clearAll();
        if (shouldResetScreen) shouldResetScreen = false;

        const lastChar = fullExpression.slice(-1);
        const isLastOperator = ['+', '-', '*', '/', '%'].includes(lastChar);

        // If user just typed a number, add it to expression
        if (currentInput !== '') {
            fullExpression += currentInput + ' ' + operator + ' ';
            currentInput = '';
        } else if (isLastOperator) {
            // Swap operator if no new number was entered (e.g. 5 + changes to 5 *)
            fullExpression = fullExpression.slice(0, -3) + ' ' + operator + ' ';
        }

        updateDisplay();
    }

    function calculate() {
        if (currentInput === 'Error') return;

        let expressionToEvaluate = fullExpression + currentInput;

        // Clean up expression (replace display chars with JS math operators if needed)
        // Here we use standard operators so it's mostly fine, but let's handle % specifically if needed or just use JS
        // JS '%' is modulo, but in calculators it often means percentage of.
        // For simplicity in this "Smart" calculator, let's treat % as /100 if it's a unary, or mod if binary?
        // Standard calc behavior: 50% = 0.5. 50 + 10% = 55. This is complex. 
        // Let's stick to standard JS eval for simplicity in this V1, but 'smart' might imply better % handling.
        // Let's replace '%' with '/100' for simple percentages for now as a "Smart" feature for direct values.
        // Regex to replace numbers followed by % with number/100

        expressionToEvaluate = expressionToEvaluate.replace(/(\d+(\.\d+)?)%/g, '($1/100)');

        try {
            // Safety check? For a local calculator tool, eval is acceptable if input is strictly controlled.
            // We only allow numbers and operators.
            if (!expressionToEvaluate) return;

            // Use Function constructor as a slightly safer eval for math
            const result = new Function('return ' + expressionToEvaluate)();

            if (!isFinite(result) || isNaN(result)) {
                currentInput = 'Error';
            } else {
                addToHistory(expressionToEvaluate, result);
                currentInput = parseFloat(result.toFixed(8)).toString(); // Max decimals
                fullExpression = '';
            }
        } catch (error) {
            currentInput = 'Error';
        }

        shouldResetScreen = true;
        updateDisplay();
    }

    function clearAll() {
        currentInput = 'Calculate Here';
        fullExpression = '';
        shouldResetScreen = false;
        isPlaceholder = true;
        updateDisplay();
    }

    function deleteLast() {
        if (shouldResetScreen) {
            clearAll();
            return;
        }
        currentInput = currentInput.toString().slice(0, -1);
        if (currentInput === '' || currentInput === '-') currentInput = '0';
        updateDisplay();
    }

    function negate() {
        if (currentInput === '0' || shouldResetScreen) return;
        if (currentInput.startsWith('-')) {
            currentInput = currentInput.substring(1);
        } else {
            currentInput = '-' + currentInput;
        }
        updateDisplay();
    }

    function updateDisplay() {
        displayResult.textContent = currentInput;
        displayExpression.textContent = fullExpression;

        // Dynamic font size if number is too long
        if (currentInput.length > 10) {
            displayResult.style.fontSize = '1.8rem';
        } else {
            displayResult.style.fontSize = '2.5rem';
        }
    }

    function animateButton(btn) {
        btn.style.transform = 'scale(0.95)';
        setTimeout(() => btn.style.transform = '', 100);
    }

    // --- History Logic ---

    function addToHistory(expr, res) {
        const item = { expr, res };
        history.unshift(item); // Add to beginning
        if (history.length > 10) history.pop(); // Keep last 10
        renderHistory();
    }

    function renderHistory() {
        historyList.innerHTML = '';
        if (history.length === 0) {
            historyList.innerHTML = '<p class="empty-msg">No history yet</p>';
            return;
        }

        history.forEach(item => {
            const div = document.createElement('div');
            div.className = 'history-item';
            div.innerHTML = `
                <div class="history-expression">${item.expr} =</div>
                <div class="history-result">${item.res}</div>
            `;
            div.addEventListener('click', () => {
                currentInput = item.res.toString();
                fullExpression = '';
                shouldResetScreen = true; // Prepare for new calculation using this result
                updateDisplay();
                toggleHistory();
            });
            historyList.appendChild(div);
        });
    }

    function toggleHistory() {
        historyPanel.classList.toggle('active');
    }

    historyBtn.addEventListener('click', toggleHistory);
    closeHistoryBtn.addEventListener('click', toggleHistory);

    clearHistoryBtn.addEventListener('click', () => {
        history = [];
        renderHistory();
    });

    // Close history when clicking calculator body
    document.querySelector('.calculator-container').addEventListener('click', (e) => {
        if (!e.target.closest('#history-btn') && historyPanel.classList.contains('active')) {
            historyPanel.classList.remove('active');
        }
    });

    updateDisplay();
});
