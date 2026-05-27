// script.js — Сбор сена КАСАНИЕМ игрока + стационарные пушки + дверь

(function() {
    // ---------- НАСТРОЙКИ ----------
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');
    canvas.width = 1300;
    canvas.height = 650;
    
    // ---------- ПОЗИЦИИ СТАЦИОНАРНЫХ ПУШЕК ----------
    const fenceX = 150;
    const cannonPositions = [
        { x: fenceX + 15, y: canvas.height * 0.35, name: "Верхняя пушка" },
        { x: fenceX + 15, y: canvas.height * 0.65, name: "Нижняя пушка" }
    ];
    
    // ---------- ДВЕРЬ (только для игрока) ----------
    const door = {
        x: fenceX + 5,
        y: canvas.height / 2 - 25,
        width: 35,
        height: 50
    };
    
    // ---------- ИГРОК ----------
    let player = {
        x: fenceX + 60,
        y: canvas.height / 2,
        radius: 16,
        speed: 5.2
    };
    
    // ---------- УПРАВЛЕНИЕ ----------
    const keys = {
        ArrowUp: false, ArrowDown: false, ArrowLeft: false, ArrowRight: false,
        w: false, s: false, a: false, d: false
    };
    
    // ---------- ИГРОВЫЕ ОБЪЕКТЫ ----------
    let zombies = [];
    let moneyDrops = [];
    let hayItems = [];
    
    // ---------- ОРУЖИЕ ----------
    let weapons = [
        { id: 0, name: "🏹 Базовая пушка", damage: 24, cooldownMax: 28, currentCd: 0, price: 0, owned: true, range: 400, color: "#b87c4f", bulletColor: "#ffdd77" },
        { id: 1, name: "💥 Дробовик", damage: 42, cooldownMax: 38, currentCd: 0, price: 320, owned: false, range: 370, color: "#cd7a32", bulletColor: "#ffaa44", spread: true },
        { id: 2, name: "🔥 Скорострел", damage: 18, cooldownMax: 14, currentCd: 0, price: 650, owned: false, range: 430, color: "#d9534f", bulletColor: "#ff8844" },
        { id: 3, name: "⚡ Пушка бога", damage: 95, cooldownMax: 72, currentCd: 0, price: 1500, owned: false, range: 480, color: "#7755cc", bulletColor: "#ffffff" }
    ];
    
    let activeWeaponId = 0;
    let bullets = [];
    
    // ---------- РЕСУРСЫ ----------
    let coins = 350;
    let hay = 0;
    let killCount = 0;
    
    // ---------- СПАВН ЗОМБИ (всегда 3-4) ----------
    const MIN_ZOMBIES = 3;
    const MAX_ZOMBIES = 4;
    
    // ---------- ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ----------
    function updateUI() {
        document.getElementById('coinValue').innerText = Math.floor(coins);
        document.getElementById('hayValue').innerText = hay;
        document.getElementById('killValue').innerText = killCount;
        const activeWeapon = weapons.find(w => w.id === activeWeaponId);
        if(activeWeapon) {
            document.getElementById('activeWeaponDisplay').innerHTML = activeWeapon.name;
        }
        renderShop();
    }
    
    function showMessage(text, isError = false) {
        const existing = document.querySelector('.game-toast');
        if(existing) existing.remove();
        const toast = document.createElement('div');
        toast.className = 'game-toast';
        toast.textContent = text;
        if(isError) toast.style.background = '#882222';
        document.body.appendChild(toast);
        setTimeout(() => toast.remove(), 2000);
    }
    
    // Магазин
    function renderShop() {
        const container = document.getElementById('weaponsShop');
        if(!container) return;
        container.innerHTML = '';
        
        weapons.forEach(weapon => {
            const card = document.createElement('div');
            card.className = `weapon-card ${weapon.owned ? (activeWeaponId === weapon.id ? 'active' : '') : ''}`;
            if(!weapon.owned && coins < weapon.price) card.classList.add('disabled');
            
            card.innerHTML = `
                <div class="weapon-name">${weapon.name}</div>
                <div class="weapon-price">${weapon.owned ? '✅ Установлена' : `💰 ${weapon.price} монет`}</div>
                <div class="weapon-stats">⚔️ урон ${weapon.damage} | 🎯 дальность ${weapon.range}</div>
            `;
            
            if(!weapon.owned) {
                card.addEventListener('click', () => {
                    if(coins >= weapon.price) {
                        coins -= weapon.price;
                        weapon.owned = true;
                        updateUI();
                        showMessage(`🎉 Куплена ${weapon.name}! Пушки обновлены.`);
                    } else {
                        showMessage(`🧟 Не хватает монет! Нужно ${weapon.price}💰`, true);
                    }
                });
            } else {
                card.addEventListener('click', () => {
                    activeWeaponId = weapon.id;
                    updateUI();
                    showMessage(`🔫 Активное оружие: ${weapon.name}`);
                });
            }
            container.appendChild(card);
        });
    }
    
    // Спавн зомби
    function spawnZombie() {
        let side = Math.floor(Math.random() * 4);
        let x, y;
        if(side === 0) {
            x = fenceX + 80 + Math.random() * (canvas.width - fenceX - 100);
            y = -40;
        } else if(side === 1) {
            x = fenceX + 80 + Math.random() * (canvas.width - fenceX - 100);
            y = canvas.height + 40;
        } else if(side === 2) {
            x = canvas.width + 40;
            y = 40 + Math.random() * (canvas.height - 80);
        } else {
            x = fenceX + 40 + Math.random() * 100;
            y = 40 + Math.random() * (canvas.height - 80);
        }
        
        const health = 38 + Math.floor(killCount / 25) * 5;
        zombies.push({
            x: x, y: y, radius: 16,
            hp: health, maxHp: health,
            speed: 0.85 + Math.min(1.8, killCount / 180),
            reward: 16 + Math.floor(killCount / 20)
        });
    }
    
    // Поддержание количества зомби (3-4)
    function maintainZombieCount() {
        if(zombies.length < MIN_ZOMBIES) {
            const toSpawn = MIN_ZOMBIES - zombies.length;
            for(let i = 0; i < toSpawn; i++) spawnZombie();
        } else if(zombies.length < MAX_ZOMBIES && Math.random() < 0.02) {
            spawnZombie();
        }
        if(zombies.length === 0) {
            for(let i=0;i<3;i++) spawnZombie();
        }
    }
    
    // Выпадение монет
    function dropMoney(x, y, amount) {
        moneyDrops.push({ x: x, y: y, value: amount, radius: 10 });
    }
    
    // Стрельба из пушек
    function updateStationaryCannons() {
        const weapon = weapons.find(w => w.id === activeWeaponId);
        if(!weapon || !weapon.owned) return;
        
        for(let cannon of cannonPositions) {
            if(weapon.currentCd > 0) {
                continue;
            }
            
            let closest = null;
            let minDist = weapon.range;
            for(let z of zombies) {
                const dist = Math.hypot(z.x - cannon.x, z.y - cannon.y);
                if(dist < minDist) {
                    minDist = dist;
                    closest = z;
                }
            }
            
            if(closest) {
                weapon.currentCd = weapon.cooldownMax;
                if(weapon.spread) {
                    for(let z of zombies) {
                        if(Math.hypot(z.x - closest.x, z.y - closest.y) < 60) {
                            z.hp -= weapon.damage * 0.65;
                        }
                    }
                } else {
                    closest.hp -= weapon.damage;
                }
                bullets.push({
                    x: cannon.x, y: cannon.y,
                    tx: closest.x, ty: closest.y,
                    life: 7
                });
            }
        }
        if(weapon.currentCd > 0) weapon.currentCd--;
    }
    
    // Движение зомби (не могут пройти дверь)
    function updateZombies() {
        for(let i = 0; i < zombies.length; i++) {
            const z = zombies[i];
            let dx = player.x - z.x;
            let dy = player.y - z.y;
            const dist = Math.hypot(dx, dy);
            if(dist > 0.5) {
                let move = Math.min(z.speed, dist);
                let newX = z.x + (dx / dist) * move;
                let newY = z.y + (dy / dist) * move;
                
                if(newX < fenceX + 12 && newX < z.x) {
                    newX = fenceX + 12;
                }
                z.x = newX;
                z.y = newY;
            }
            
            if(z.hp <= 0) {
                dropMoney(z.x, z.y, z.reward);
                coins += z.reward;
                killCount++;
                zombies.splice(i,1);
                i--;
                updateUI();
            }
        }
    }
    
    // Движение игрока с дверью
    function updatePlayer() {
        let moveX = 0, moveY = 0;
        if(keys.ArrowUp || keys.w) moveY -= 1;
        if(keys.ArrowDown || keys.s) moveY += 1;
        if(keys.ArrowLeft || keys.a) moveX -= 1;
        if(keys.ArrowRight || keys.d) moveX += 1;
        
        if(moveX !== 0 || moveY !== 0) {
            const len = Math.hypot(moveX, moveY);
            moveX = moveX/len * player.speed;
            moveY = moveY/len * player.speed;
        }
        
        let newX = player.x + moveX;
        let newY = player.y + moveY;
        
        newX = Math.min(Math.max(newX, 30), canvas.width - 30);
        newY = Math.min(Math.max(newY, 35), canvas.height - 35);
        
        const isInDoor = (newY > door.y - 10 && newY < door.y + door.height + 10) && 
                         ((newX < fenceX + 10 && player.x > fenceX) || (newX > fenceX && player.x < fenceX));
        
        if(!isInDoor && newX < fenceX && player.x >= fenceX) {
            newX = fenceX;
        }
        if(!isInDoor && newX > fenceX && player.x <= fenceX) {
            newX = fenceX;
        }
        
        player.x = newX;
        player.y = newY;
    }
    
    // Сбор монет касанием
    function collectMoney() {
        for(let i=0; i<moneyDrops.length; i++) {
            const drop = moneyDrops[i];
            const dist = Math.hypot(player.x - drop.x, player.y - drop.y);
            if(dist < player.radius + drop.radius) {
                coins += drop.value;
                moneyDrops.splice(i,1);
                i--;
                updateUI();
                showMessage(`+${drop.value}💰`, false);
            }
        }
    }
    
    // ★★★ СБОР СЕНА КАСАНИЕМ ★★★
    function collectHayByTouch() {
        for(let i = 0; i < hayItems.length; i++) {
            const hayItem = hayItems[i];
            const distToPlayer = Math.hypot(player.x - hayItem.x, player.y - hayItem.y);
            // Если игрок касается сена (расстояние меньше суммы радиусов)
            if(distToPlayer < player.radius + hayItem.radius) {
                coins += hayItem.value;
                hay += 1;
                showMessage(`🌾 +${hayItem.value}💰 и сено! Касание!`, false);
                hayItems.splice(i, 1);
                i--;
                updateUI();
            }
        }
    }
    
    // Спавн сена
    function spawnHay() {
        if(hayItems.length < 12 && Math.random() < 0.025) {
            hayItems.push({
                x: fenceX + 60 + Math.random() * (canvas.width - fenceX - 100),
                y: 40 + Math.random() * (canvas.height - 80),
                radius: 12,
                value: 6 + Math.floor(Math.random() * 15)
            });
        }
    }
    
    // Пули
    function updateBullets() {
        for(let i=0; i<bullets.length; i++) {
            bullets[i].life--;
            if(bullets[i].life <= 0) bullets.splice(i,1), i--;
        }
    }
    
    // ---------- ОТРИСОВКА ----------
    function draw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Фон
        ctx.fillStyle = '#6e9f55';
        ctx.fillRect(0,0,canvas.width,canvas.height);
        for(let i=0;i<20;i++) {
            ctx.fillStyle = '#558844';
            ctx.fillRect(0, i*45, canvas.width, 4);
        }
        
        // Забор
        ctx.fillStyle = '#aa7942';
        ctx.fillRect(fenceX-8, 0, 16, canvas.height);
        for(let i=0;i<15;i++) {
            ctx.fillStyle = '#c9964e';
            ctx.fillRect(fenceX-12, i*55, 24, 12);
        }
        
        // Дверь
        ctx.fillStyle = '#8b5a2b';
        ctx.fillRect(door.x, door.y, door.width, door.height);
        ctx.fillStyle = '#c9964e';
        ctx.fillRect(door.x+5, door.y+5, 8, 18);
        ctx.fillStyle = '#ffd966';
        ctx.font = "bold 12px monospace";
        ctx.fillText("🚪", door.x+12, door.y+30);
        ctx.fillStyle = "#efc88b";
        ctx.font = "9px monospace";
        ctx.fillText("ТОЛЬКО ГЕРОЙ", door.x-8, door.y-5);
        
        // Пушки
        for(let cannon of cannonPositions) {
            ctx.fillStyle = '#6b4c2c';
            ctx.fillRect(cannon.x-8, cannon.y-12, 24, 28);
            ctx.fillStyle = '#bc8f50';
            ctx.beginPath();
            ctx.ellipse(cannon.x+4, cannon.y, 14, 10, 0, 0, Math.PI*2);
            ctx.fill();
            ctx.fillStyle = '#ffd966';
            ctx.font = "18px monospace";
            ctx.fillText("🔫", cannon.x-3, cannon.y+6);
        }
        
        // Игрок
        ctx.beginPath();
        ctx.arc(player.x, player.y, player.radius, 0, Math.PI*2);
        ctx.fillStyle = '#5af05a';
        ctx.fill();
        ctx.strokeStyle = '#2c821a';
        ctx.lineWidth=2;
        ctx.stroke();
        ctx.fillStyle = '#17500a';
        ctx.font = "bold 11px monospace";
        ctx.fillText("🛡️ ГЕРОЙ", player.x-20, player.y-12);
        
        // Монеты
        for(let drop of moneyDrops) {
            ctx.beginPath();
            ctx.arc(drop.x, drop.y, drop.radius-2, 0, Math.PI*2);
            ctx.fillStyle = '#ffcc44';
            ctx.fill();
            ctx.fillStyle = '#aa7733';
            ctx.font = "bold 12px monospace";
            ctx.fillText("💰", drop.x-9, drop.y-6);
            ctx.fillStyle = '#d49a2a';
            ctx.fillText(`+${drop.value}`, drop.x-8, drop.y+5);
        }
        
        // Сено (с анимацией пульсации для привлечения внимания)
        for(let h of hayItems) {
            ctx.beginPath();
            ctx.arc(h.x, h.y, h.radius + Math.sin(Date.now() * 0.005) * 2, 0, Math.PI*2);
            ctx.fillStyle = '#e7b348';
            ctx.fill();
            ctx.fillStyle = '#b87a2a';
            ctx.font = "22px sans-serif";
            ctx.fillText("🌾", h.x-11, h.y-10);
            ctx.fillStyle = '#ffffbb';
            ctx.font = "bold 10px monospace";
            ctx.fillText(`+${h.value}`, h.x-8, h.y+5);
            // Анимированный кружок вокруг
            ctx.beginPath();
            ctx.arc(h.x, h.y, h.radius + 4, 0, Math.PI*2);
            ctx.strokeStyle = '#ffdd88';
            ctx.lineWidth = 1.5;
            ctx.stroke();
        }
        
        // Зомби
        for(let z of zombies) {
            ctx.beginPath();
            ctx.arc(z.x, z.y, z.radius, 0, Math.PI*2);
            ctx.fillStyle = '#4a6b3a';
            ctx.fill();
            ctx.fillStyle = '#2e2b1a';
            ctx.fillRect(z.x-11, z.y-9, 22, 8);
            ctx.fillStyle = "#a04040";
            ctx.beginPath();
            ctx.arc(z.x-6, z.y-4, 3, 0, Math.PI*2);
            ctx.arc(z.x+6, z.y-4, 3, 0, Math.PI*2);
            ctx.fill();
            ctx.fillStyle = "#cfb57b";
            ctx.fillText("🧟", z.x-14, z.y-15);
            const percent = z.hp/z.maxHp;
            ctx.fillStyle = '#c0392b';
            ctx.fillRect(z.x-20, z.y-24, 40, 6);
            ctx.fillStyle = '#2ecc71';
            ctx.fillRect(z.x-20, z.y-24, 40*percent, 6);
        }
        
        // Пули
        for(let b of bullets) {
            ctx.beginPath();
            ctx.moveTo(b.x, b.y);
            ctx.lineTo(b.tx, b.ty);
            ctx.strokeStyle = '#ffdb7e';
            ctx.lineWidth = 3;
            ctx.stroke();
        }
        
        // Инфо
        ctx.font = "bold 16px monospace";
        ctx.fillStyle = "#ffffd0";
        ctx.shadowBlur = 3;
        ctx.fillText(`🧟 Зомби: ${zombies.length} | 🔫 ${weapons.find(w=>w.id===activeWeaponId)?.name}`, fenceX+20, 40);
        ctx.font = "12px monospace";
        ctx.fillStyle = "#90ff90";
        ctx.fillText("✨ ПОДОЙДИТЕ К СЕНУ — ОНО СОБЕРЁТСЯ САМО!", fenceX+20, 70);
        ctx.fillStyle = "#faefb0";
        ctx.fillText("Дверь только для вас!", fenceX+5, door.y+door.height+15);
        ctx.shadowBlur = 0;
    }
    
    // ---------- ОСНОВНОЙ ЦИКЛ ----------
    function updateGame() {
        updatePlayer();
        updateZombies();
        updateStationaryCannons();
        collectMoney();
        collectHayByTouch();   // ★ Сбор сена касанием ★
        maintainZombieCount();
        spawnHay();
        updateBullets();
        
        const weapon = weapons.find(w => w.id === activeWeaponId);
        if(weapon && weapon.currentCd > 0) weapon.currentCd--;
    }
    
    // ---------- УПРАВЛЕНИЕ ----------
    function setupControls() {
        window.addEventListener('keydown', (e) => {
            if(keys.hasOwnProperty(e.key)) keys[e.key] = true;
            if(e.key === ' ' || e.key === 'Space') e.preventDefault();
        });
        window.addEventListener('keyup', (e) => {
            if(keys.hasOwnProperty(e.key)) keys[e.key] = false;
        });
    }
    
    // ---------- ЗАПУСК ----------
    function gameLoop() {
        updateGame();
        draw();
        requestAnimationFrame(gameLoop);
    }
    
    function init() {
        for(let i=0;i<3;i++) spawnZombie();
        for(let i=0;i<4;i++) spawnHay();
        updateUI();
        setupControls();
        gameLoop();
    }
    
    init();
})();