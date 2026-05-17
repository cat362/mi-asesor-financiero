// app.js
document.addEventListener('DOMContentLoaded', () => {
    
    // Configuración Inicial y Estado
    const STORAGE_KEY = 'mi_asesor_financiero_data';
    
    // Estado por defecto: Inicia con los 60 soles en gastos personales como se acordó
    const defaultState = {
        total: 60.00,
        ahorro: 0.00,
        personal: 60.00,
        gustos: 0.00,
        ayuda: 0.00,
        history: [
            { id: Date.now(), type: 'income', amount: 60.00, desc: 'Saldo inicial (Supervivencia)', cat: 'personal', date: new Date().toISOString() }
        ]
    };

    let state = JSON.parse(localStorage.getItem(STORAGE_KEY)) || defaultState;

    // Elementos del DOM
    const totalBalanceEl = document.getElementById('total-balance');
    const amtAhorroEl = document.getElementById('amt-ahorro');
    const amtPersonalEl = document.getElementById('amt-personal');
    const amtGustosEl = document.getElementById('amt-gustos');
    const amtAyudaEl = document.getElementById('amt-ayuda');
    const budgetSection = document.getElementById('budget-section');
    const expenseListEl = document.getElementById('expense-list');

    // Modales y Botones
    const btnAddExpense = document.getElementById('btn-add-expense');
    const btnAddIncome = document.getElementById('btn-add-income');
    const expenseModal = document.getElementById('expense-modal');
    const incomeModal = document.getElementById('income-modal');
    const btnCancelExpense = document.getElementById('btn-cancel-expense');
    const btnCancelIncome = document.getElementById('btn-cancel-income');
    
    // Formularios
    const expenseForm = document.getElementById('expense-form');
    const incomeForm = document.getElementById('income-form');

    // Funciones de Formateo
    const formatMoney = (amount) => `S/. ${parseFloat(amount).toFixed(2)}`;
    const formatDate = (isoString) => {
        const d = new Date(isoString);
        return d.toLocaleDateString('es-PE', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
    };

    // Actualizar UI
    const updateUI = () => {
        totalBalanceEl.textContent = formatMoney(state.total);
        
        amtAhorroEl.textContent = formatMoney(state.ahorro);
        amtPersonalEl.textContent = formatMoney(state.personal);
        amtGustosEl.textContent = formatMoney(state.gustos);
        amtAyudaEl.textContent = formatMoney(state.ayuda);

        // Mostrar sección de presupuesto si hay ahorros o el sueldo ha llegado
        if(state.total > 100 || state.ahorro > 0) {
            budgetSection.classList.remove('hidden');
        } else {
            // Modo supervivencia (solo 60 soles)
            budgetSection.classList.add('hidden');
        }

        renderHistory();
        saveState();
    };

    // Renderizar Historial
    const renderHistory = () => {
        expenseListEl.innerHTML = '';
        if (state.history.length === 0) {
            expenseListEl.innerHTML = '<p style="color: var(--text-muted); text-align: center; font-size: 0.875rem;">No hay movimientos aún.</p>';
            return;
        }

        // Mostrar solo los últimos 15 movimientos, los más recientes primero
        const recentHistory = [...state.history].sort((a,b) => b.id - a.id).slice(0, 15);

        recentHistory.forEach(item => {
            const isExpense = item.type === 'expense';
            const color = isExpense ? 'var(--cat-gasto)' : 'var(--cat-ahorro)';
            const sign = isExpense ? '-' : '+';
            
            let catLabel = item.cat;
            if(item.cat === 'personal') catLabel = 'Personal';
            if(item.cat === 'ahorro') catLabel = 'Ahorro';
            if(item.cat === 'gustos') catLabel = 'Gustos';
            if(item.cat === 'ayuda') catLabel = 'Ayuda';

            const div = document.createElement('div');
            div.className = 'expense-item';
            div.innerHTML = `
                <div class="expense-info">
                    <div class="desc">${item.desc}</div>
                    <div class="cat">${catLabel} • ${formatDate(item.date)}</div>
                </div>
                <div class="expense-amount" style="color: ${color}">
                    ${sign}${formatMoney(item.amount)}
                </div>
            `;
            expenseListEl.appendChild(div);
        });
    };

    // Guardar en LocalStorage
    const saveState = () => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    };

    // Manejo de Modales
    const openModal = (modal) => modal.classList.add('active');
    const closeModal = (modal) => modal.classList.remove('active');

    btnAddExpense.addEventListener('click', () => {
        // Si estamos en modo supervivencia (solo hay saldo en personal), preseleccionar y bloquear otras opciones temporalmente no es necesario, pero es bueno UX
        openModal(expenseModal);
    });
    
    btnAddIncome.addEventListener('click', () => openModal(incomeModal));
    
    btnCancelExpense.addEventListener('click', () => closeModal(expenseModal));
    btnCancelIncome.addEventListener('click', () => closeModal(incomeModal));

    // Cerrar modales al hacer clic fuera
    window.addEventListener('click', (e) => {
        if(e.target === expenseModal) closeModal(expenseModal);
        if(e.target === incomeModal) closeModal(incomeModal);
    });

    // Agregar Gasto
    expenseForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const desc = document.getElementById('exp-desc').value;
        const amount = parseFloat(document.getElementById('exp-amount').value);
        const cat = document.getElementById('exp-cat').value;

        if(!desc || isNaN(amount) || amount <= 0) return;

        // Descontar del balance
        if(state[cat] < amount) {
            alert(`¡Cuidado! No tienes saldo suficiente en la categoría "${cat}".`);
            // Opcional: Podríamos permitir el gasto y que quede en negativo, pero mejor avisar
        }

        state[cat] -= amount;
        state.total -= amount;

        state.history.push({
            id: Date.now(),
            type: 'expense',
            amount: amount,
            desc: desc,
            cat: cat,
            date: new Date().toISOString()
        });

        expenseForm.reset();
        closeModal(expenseModal);
        updateUI();
    });

    // Agregar Ingreso
    incomeForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const amount = parseFloat(document.getElementById('inc-amount').value);
        const type = document.getElementById('inc-type').value;

        if(isNaN(amount) || amount <= 0) return;

        if (type === 'full') {
            // Distribución 50-30-10-10
            state.ahorro += amount * 0.50;
            state.personal += amount * 0.30;
            state.gustos += amount * 0.10;
            state.ayuda += amount * 0.10;
            
            state.history.push({
                id: Date.now(),
                type: 'income',
                amount: amount,
                desc: 'Sueldo Mensual (Distribuido)',
                cat: 'ahorro', // Categoría principal para el registro
                date: new Date().toISOString()
            });
        } else {
            // Va directo a gastos personales (supervivencia)
            state.personal += amount;
            state.history.push({
                id: Date.now(),
                type: 'income',
                amount: amount,
                desc: 'Ingreso Extra (Directo a Personal)',
                cat: 'personal',
                date: new Date().toISOString()
            });
        }

        state.total += amount;

        incomeForm.reset();
        closeModal(incomeModal);
        updateUI();
    });

    // Inicializar
    updateUI();
});
