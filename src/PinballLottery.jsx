import React, { useState, useEffect, useRef } from 'react';

const PinballLottery = () => {
    const canvasRef = useRef(null);
    const [numParticipants, setNumParticipants] = useState(5);
    const [gameStarted, setGameStarted] = useState(false);
    const [rankings, setRankings] = useState([]);
    const [gameFinished, setGameFinished] = useState(false);

    const gameState = useRef({
        balls: [],
        pins: [],
        spinners: [],
        bumpers: [],
        platforms: [],
        portals: [],
        windZones: [],
        finalObstacles: [],
        finishedBalls: [],
        animationId: null
    });

    const colors = [
        '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8',
        '#F7DC6F', '#BB8FCE', '#85C1E2', '#F8B739', '#52B788'
    ];

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        const gravity = 0.28;
        const friction = 0.985;
        const bounceFactor = 0.7;

        // 핀 생성
        const createPins = () => {
            const pins = [];
            const rows = 28;
            const startY = 100;
            const rowSpacing = 42;

            for (let row = 0; row < rows; row++) {
                const pinsInRow = Math.min(row + 3, 18);
                for (let i = 0; i < pinsInRow; i++) {
                    const x = 30 + (740 / (pinsInRow + 1)) * (i + 1);
                    pins.push({
                        x: x,
                        y: startY + row * rowSpacing,
                        radius: 4
                    });
                }
            }
            return pins;
        };

        // 회전 장애물 생성
        const createSpinners = () => {
            return [
                { x: 150, y: 280, angle: 0, speed: 0.03, length: 90 },
                { x: 650, y: 280, angle: Math.PI, speed: -0.03, length: 90 },
                { x: 400, y: 480, angle: 0, speed: 0.04, length: 100 },
                { x: 250, y: 680, angle: Math.PI/2, speed: -0.025, length: 85 },
                { x: 550, y: 680, angle: 0, speed: 0.025, length: 85 },
                { x: 400, y: 880, angle: Math.PI, speed: -0.035, length: 95 },
                { x: 200, y: 1030, angle: 0, speed: 0.03, length: 80 },
                { x: 600, y: 1030, angle: Math.PI, speed: -0.03, length: 80 }
            ];
        };

        // 범퍼 생성 (튕겨내는 원형 장애물)
        const createBumpers = () => {
            return [
                { x: 150, y: 400, radius: 25, power: 8 },
                { x: 650, y: 400, radius: 25, power: 8 },
                { x: 400, y: 600, radius: 30, power: 10 },
                { x: 300, y: 800, radius: 25, power: 8 },
                { x: 500, y: 800, radius: 25, power: 8 },
                { x: 400, y: 1000, radius: 28, power: 9 }
            ];
        };

        // 움직이는 플랫폼 생성
        const createPlatforms = () => {
            return [
                { x: 200, y: 350, width: 80, height: 10, vx: 3, minX: 50, maxX: 350 },
                { x: 520, y: 350, width: 80, height: 10, vx: -3, minX: 450, maxX: 750 },
                { x: 300, y: 550, width: 100, height: 10, vx: 3.5, minX: 100, maxX: 500 },
                { x: 350, y: 750, width: 90, height: 10, vx: -3, minX: 200, maxX: 600 },
                { x: 250, y: 950, width: 100, height: 10, vx: 3.2, minX: 80, maxX: 500 }
            ];
        };

        // 포탈 생성 (한쪽으로 들어가면 다른쪽으로 나옴)
        const createPortals = () => {
            return [
                {
                    x: 100, y: 500, radius: 20,
                    targetX: 700, targetY: 500,
                    color: '#FF1493', active: true, cooldown: 0
                },
                {
                    x: 700, y: 700, radius: 20,
                    targetX: 100, targetY: 700,
                    color: '#00CED1', active: true, cooldown: 0
                }
            ];
        };

        // 바람 구역 생성 (공을 밀어냄) - 모두 대각선 방향
        const createWindZones = () => {
            return [
                { x: 50, y: 400, width: 120, height: 100, vx: 3, vy: -4, angle: -0.93 },
                { x: 630, y: 600, width: 120, height: 100, vx: -3, vy: -3, angle: 2.36 },
                { x: 340, y: 800, width: 120, height: 100, vx: 2, vy: -5, angle: -1.19 },
                { x: 150, y: 1000, width: 100, height: 80, vx: 4, vy: -3, angle: -0.64 }
            ];
        };

        // 골인 직전 장애물들
        const createFinalObstacles = () => {
            return [
                // 마지막 회전 장애물들
                { type: 'spinner', x: 150, y: 1150, angle: 0, speed: 0.04, length: 70 },
                { type: 'spinner', x: 400, y: 1120, angle: Math.PI/2, speed: -0.05, length: 80 },
                { type: 'spinner', x: 650, y: 1150, angle: Math.PI, speed: 0.04, length: 70 },
                // 마지막 범퍼들
                { type: 'bumper', x: 250, y: 1170, radius: 20, power: 10 },
                { type: 'bumper', x: 550, y: 1170, radius: 20, power: 10 },
                // 움직이는 작은 플랫폼들
                { type: 'platform', x: 100, y: 1180, width: 60, height: 8, vx: 4, minX: 50, maxX: 250 },
                { type: 'platform', x: 540, y: 1180, width: 60, height: 8, vx: -4, minX: 550, maxX: 750 }
            ];
        };

        gameState.current.pins = createPins();
        gameState.current.spinners = createSpinners();
        gameState.current.bumpers = createBumpers();
        gameState.current.platforms = createPlatforms();
        gameState.current.portals = createPortals();
        gameState.current.windZones = createWindZones();
        gameState.current.finalObstacles = createFinalObstacles();

        const drawPin = (pin) => {
            ctx.beginPath();
            ctx.arc(pin.x, pin.y, pin.radius, 0, Math.PI * 2);
            ctx.fillStyle = '#FFD700';
            ctx.fill();
            ctx.strokeStyle = '#FFA500';
            ctx.lineWidth = 1;
            ctx.stroke();
        };

        const drawSpinner = (spinner) => {
            ctx.save();
            ctx.translate(spinner.x, spinner.y);
            ctx.rotate(spinner.angle);

            // 회전 막대
            ctx.fillStyle = '#FF6347';
            ctx.fillRect(-spinner.length/2, -5, spinner.length, 10);

            // 중심점
            ctx.beginPath();
            ctx.arc(0, 0, 8, 0, Math.PI * 2);
            ctx.fillStyle = '#8B0000';
            ctx.fill();

            ctx.restore();
        };

        const drawBumper = (bumper) => {
            ctx.beginPath();
            ctx.arc(bumper.x, bumper.y, bumper.radius, 0, Math.PI * 2);
            const gradient = ctx.createRadialGradient(
                bumper.x - 8, bumper.y - 8, 5,
                bumper.x, bumper.y, bumper.radius
            );
            gradient.addColorStop(0, '#00FF88');
            gradient.addColorStop(1, '#00AA55');
            ctx.fillStyle = gradient;
            ctx.fill();
            ctx.strokeStyle = '#FFF';
            ctx.lineWidth = 2;
            ctx.stroke();
        };

        const drawPlatform = (platform) => {
            ctx.fillStyle = '#9B59B6';
            ctx.fillRect(platform.x, platform.y, platform.width, platform.height);
            ctx.strokeStyle = '#FFF';
            ctx.lineWidth = 2;
            ctx.strokeRect(platform.x, platform.y, platform.width, platform.height);
        };

        const drawWalls = () => {
            // 왼쪽 벽
            ctx.fillStyle = '#2C3E50';
            ctx.fillRect(0, 80, 30, 1170);

            // 오른쪽 벽
            ctx.fillRect(770, 80, 30, 1170);

            ctx.strokeStyle = '#34495E';
            ctx.lineWidth = 2;
            ctx.strokeRect(0, 80, 30, 1170);
            ctx.strokeRect(770, 80, 30, 1170);
        };

        const drawPortal = (portal) => {
            if (!portal.active) return;

            ctx.save();
            ctx.beginPath();
            ctx.arc(portal.x, portal.y, portal.radius, 0, Math.PI * 2);

            const gradient = ctx.createRadialGradient(
                portal.x, portal.y, 5,
                portal.x, portal.y, portal.radius
            );
            gradient.addColorStop(0, portal.color);
            gradient.addColorStop(0.5, portal.color + '99');
            gradient.addColorStop(1, portal.color + '33');
            ctx.fillStyle = gradient;
            ctx.fill();

            ctx.strokeStyle = '#FFF';
            ctx.lineWidth = 2;
            ctx.stroke();

            // 소용돌이 효과
            const time = Date.now() * 0.005;
            for (let i = 0; i < 3; i++) {
                ctx.beginPath();
                ctx.arc(portal.x, portal.y, portal.radius * (0.3 + i * 0.25), time + i, time + i + Math.PI);
                ctx.strokeStyle = '#FFF';
                ctx.lineWidth = 2;
                ctx.stroke();
            }
            ctx.restore();
        };

        const drawWindZone = (zone) => {
            ctx.save();
            ctx.globalAlpha = 0.15;
            ctx.fillStyle = '#87CEEB';
            ctx.fillRect(zone.x, zone.y, zone.width, zone.height);
            ctx.globalAlpha = 1;

            ctx.strokeStyle = '#4682B4';
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);
            ctx.strokeRect(zone.x, zone.y, zone.width, zone.height);
            ctx.setLineDash([]);

            // 바람 화살표
            const centerX = zone.x + zone.width / 2;
            const centerY = zone.y + zone.height / 2;
            const arrowLength = 30;

            ctx.translate(centerX, centerY);
            ctx.rotate(zone.angle);

            ctx.strokeStyle = '#4682B4';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(-arrowLength/2, 0);
            ctx.lineTo(arrowLength/2, 0);
            ctx.lineTo(arrowLength/2 - 8, -6);
            ctx.moveTo(arrowLength/2, 0);
            ctx.lineTo(arrowLength/2 - 8, 6);
            ctx.stroke();

            ctx.restore();
        };

        const drawBall = (ball) => {
            ctx.beginPath();
            ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
            ctx.fillStyle = ball.color;
            ctx.fill();
            ctx.strokeStyle = '#000';
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.fillStyle = '#FFF';
            ctx.font = 'bold 11px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(ball.id, ball.x, ball.y);
        };

        const checkPinCollision = (ball) => {
            gameState.current.pins.forEach(pin => {
                const dx = ball.x - pin.x;
                const dy = ball.y - pin.y;
                const dist = Math.sqrt(dx * dx + dy * dy);

                if (dist < ball.radius + pin.radius) {
                    const angle = Math.atan2(dy, dx);
                    const overlap = ball.radius + pin.radius - dist;

                    ball.x += Math.cos(angle) * overlap;
                    ball.y += Math.sin(angle) * overlap;

                    const speed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
                    ball.vx = Math.cos(angle) * speed * bounceFactor;
                    ball.vy = Math.sin(angle) * speed * bounceFactor;
                }
            });
        };

        const checkSpinnerCollision = (ball) => {
            gameState.current.spinners.forEach(spinner => {
                const cos = Math.cos(spinner.angle);
                const sin = Math.sin(spinner.angle);

                for (let side = -1; side <= 1; side += 2) {
                    const endX = spinner.x + cos * spinner.length/2 * side;
                    const endY = spinner.y + sin * spinner.length/2 * side;

                    const dx = ball.x - endX;
                    const dy = ball.y - endY;
                    const dist = Math.sqrt(dx * dx + dy * dy);

                    if (dist < ball.radius + 5) {
                        const angle = Math.atan2(dy, dx);
                        ball.vx = Math.cos(angle) * 12;
                        ball.vy = Math.sin(angle) * 12 - 3;

                        const overlap = ball.radius + 5 - dist;
                        ball.x += Math.cos(angle) * overlap;
                        ball.y += Math.sin(angle) * overlap;
                    }
                }

                // 중심부 충돌
                const centerDx = ball.x - spinner.x;
                const centerDy = ball.y - spinner.y;
                const centerDist = Math.sqrt(centerDx * centerDx + centerDy * centerDy);

                if (centerDist < ball.radius + 8) {
                    const angle = Math.atan2(centerDy, centerDx);
                    ball.vx = Math.cos(angle) * 10;
                    ball.vy = Math.sin(angle) * 10;
                }
            });
        };

        const checkBumperCollision = (ball) => {
            gameState.current.bumpers.forEach(bumper => {
                const dx = ball.x - bumper.x;
                const dy = ball.y - bumper.y;
                const dist = Math.sqrt(dx * dx + dy * dy);

                if (dist < ball.radius + bumper.radius) {
                    const angle = Math.atan2(dy, dx);
                    ball.vx = Math.cos(angle) * bumper.power;
                    ball.vy = Math.sin(angle) * bumper.power - 2;

                    const overlap = ball.radius + bumper.radius - dist;
                    ball.x += Math.cos(angle) * overlap;
                    ball.y += Math.sin(angle) * overlap;
                }
            });
        };

        const checkPlatformCollision = (ball) => {
            gameState.current.platforms.forEach(platform => {
                if (ball.x > platform.x && ball.x < platform.x + platform.width &&
                    ball.y + ball.radius > platform.y && ball.y + ball.radius < platform.y + platform.height + 10 &&
                    ball.vy > 0) {
                    ball.y = platform.y - ball.radius;
                    ball.vy *= -0.7;
                    ball.vx += platform.vx * 0.3;
                }
            });
        };

        const checkPortalCollision = (ball) => {
            gameState.current.portals.forEach(portal => {
                if (!portal.active) return;

                const dx = ball.x - portal.x;
                const dy = ball.y - portal.y;
                const dist = Math.sqrt(dx * dx + dy * dy);

                if (dist < ball.radius + portal.radius) {
                    ball.x = portal.targetX;
                    ball.y = portal.targetY;
                    ball.vx *= 1.2;
                    ball.vy *= 1.2;
                    portal.active = false;
                    portal.cooldown = 60;
                }

                if (portal.cooldown > 0) {
                    portal.cooldown--;
                    if (portal.cooldown === 0) {
                        portal.active = true;
                    }
                }
            });
        };

        const checkWindZoneCollision = (ball) => {
            gameState.current.windZones.forEach(zone => {
                if (ball.x > zone.x && ball.x < zone.x + zone.width &&
                    ball.y > zone.y && ball.y < zone.y + zone.height) {
                    // 대각선 바람은 더 부드럽게 적용
                    ball.vx += zone.vx * 0.2;
                    ball.vy += zone.vy * 0.2;
                }
            });
        };

        const checkFinalObstaclesCollision = (ball) => {
            gameState.current.finalObstacles.forEach(obstacle => {
                if (obstacle.type === 'spinner') {
                    const cos = Math.cos(obstacle.angle);
                    const sin = Math.sin(obstacle.angle);

                    for (let side = -1; side <= 1; side += 2) {
                        const endX = obstacle.x + cos * obstacle.length/2 * side;
                        const endY = obstacle.y + sin * obstacle.length/2 * side;

                        const dx = ball.x - endX;
                        const dy = ball.y - endY;
                        const dist = Math.sqrt(dx * dx + dy * dy);

                        if (dist < ball.radius + 5) {
                            const angle = Math.atan2(dy, dx);
                            ball.vx = Math.cos(angle) * 12;
                            ball.vy = Math.sin(angle) * 12 - 3;

                            const overlap = ball.radius + 5 - dist;
                            ball.x += Math.cos(angle) * overlap;
                            ball.y += Math.sin(angle) * overlap;
                        }
                    }
                } else if (obstacle.type === 'bumper') {
                    const dx = ball.x - obstacle.x;
                    const dy = ball.y - obstacle.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);

                    if (dist < ball.radius + obstacle.radius) {
                        const angle = Math.atan2(dy, dx);
                        ball.vx = Math.cos(angle) * obstacle.power;
                        ball.vy = Math.sin(angle) * obstacle.power - 2;

                        const overlap = ball.radius + obstacle.radius - dist;
                        ball.x += Math.cos(angle) * overlap;
                        ball.y += Math.sin(angle) * overlap;
                    }
                } else if (obstacle.type === 'platform') {
                    if (ball.x > obstacle.x && ball.x < obstacle.x + obstacle.width &&
                        ball.y + ball.radius > obstacle.y && ball.y + ball.radius < obstacle.y + obstacle.height + 10 &&
                        ball.vy > 0) {
                        ball.y = obstacle.y - ball.radius;
                        ball.vy *= -0.8;
                        ball.vx += obstacle.vx * 0.4;
                    }
                }
            });
        };

        const update = () => {
            if (!gameStarted) return;

            const { balls, spinners, platforms, finalObstacles, finishedBalls } = gameState.current;

            // 회전 장애물 회전
            spinners.forEach(spinner => {
                spinner.angle += spinner.speed;
            });

            // 마지막 회전 장애물들도 회전
            finalObstacles.forEach(obstacle => {
                if (obstacle.type === 'spinner') {
                    obstacle.angle += obstacle.speed;
                } else if (obstacle.type === 'platform') {
                    obstacle.x += obstacle.vx;
                    if (obstacle.x <= obstacle.minX || obstacle.x + obstacle.width >= obstacle.maxX) {
                        obstacle.vx *= -1;
                    }
                }
            });

            // 플랫폼 이동
            platforms.forEach(platform => {
                platform.x += platform.vx;
                if (platform.x <= platform.minX || platform.x + platform.width >= platform.maxX) {
                    platform.vx *= -1;
                }
            });

            balls.forEach((ball) => {
                if (ball.finished) return;

                ball.vy += gravity;
                ball.vx *= friction;
                ball.vy *= friction;

                ball.x += ball.vx;
                ball.y += ball.vy;

                // 벽 충돌 (양쪽 30px씩 벽)
                if (ball.x - ball.radius < 30) {
                    ball.x = 30 + ball.radius;
                    ball.vx *= -bounceFactor;
                }
                if (ball.x + ball.radius > 770) {
                    ball.x = 770 - ball.radius;
                    ball.vx *= -bounceFactor;
                }
                if (ball.y - ball.radius < 80) {
                    ball.y = 80 + ball.radius;
                    ball.vy *= -bounceFactor;
                }

                checkPinCollision(ball);
                checkSpinnerCollision(ball);
                checkBumperCollision(ball);
                checkPlatformCollision(ball);
                checkPortalCollision(ball);
                checkWindZoneCollision(ball);
                checkFinalObstaclesCollision(ball);

                // 바닥 도착
                if (ball.y > 1220) {
                    ball.finished = true;
                    ball.finishTime = Date.now();
                    finishedBalls.push({
                        id: ball.id,
                        color: ball.color,
                        time: ball.finishTime
                    });

                    if (finishedBalls.length === balls.length) {
                        finishedBalls.sort((a, b) => a.time - b.time);
                        setRankings(finishedBalls.map(b => b.id));
                        setGameFinished(true);
                    }
                }
            });
        };

        const draw = () => {
            ctx.fillStyle = '#1a1a2e';
            ctx.fillRect(0, 0, 800, 1250);

            ctx.fillStyle = '#0f3460';
            ctx.fillRect(0, 0, 800, 80);

            ctx.fillStyle = '#FFF';
            ctx.font = 'bold 24px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('핀볼 추첨 게임', 400, 40);

            drawWalls();
            gameState.current.windZones.forEach(drawWindZone);
            gameState.current.pins.forEach(drawPin);
            gameState.current.platforms.forEach(drawPlatform);
            gameState.current.bumpers.forEach(drawBumper);
            gameState.current.portals.forEach(drawPortal);
            gameState.current.spinners.forEach(drawSpinner);

            // 골인 직전 장애물 그리기
            gameState.current.finalObstacles.forEach(obstacle => {
                if (obstacle.type === 'spinner') {
                    drawSpinner(obstacle);
                } else if (obstacle.type === 'bumper') {
                    drawBumper(obstacle);
                } else if (obstacle.type === 'platform') {
                    drawPlatform(obstacle);
                }
            });

            gameState.current.balls.forEach(ball => {
                if (!ball.finished) {
                    drawBall(ball);
                }
            });

            ctx.strokeStyle = '#FF4444';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(0, 1220);
            ctx.lineTo(800, 1220);
            ctx.stroke();
        };

        const gameLoop = () => {
            update();
            draw();
            gameState.current.animationId = requestAnimationFrame(gameLoop);
        };

        gameLoop();

        return () => {
            if (gameState.current.animationId) {
                cancelAnimationFrame(gameState.current.animationId);
            }
        };
    }, [gameStarted]);

    const startGame = () => {
        if (numParticipants < 2 || numParticipants > 10) {
            alert('참가자는 2명에서 10명 사이로 설정해주세요!');
            return;
        }

        const balls = [];
        const spacing = 740 / (numParticipants + 1);

        for (let i = 0; i < numParticipants; i++) {
            balls.push({
                id: i + 1,
                x: 30 + spacing * (i + 1),
                y: 50,
                vx: (Math.random() - 0.5) * 2,
                vy: 0,
                radius: 12,
                color: colors[i % colors.length],
                finished: false,
                finishTime: 0
            });
        }

        gameState.current.balls = balls;
        gameState.current.finishedBalls = [];
        setRankings([]);
        setGameFinished(false);
        setGameStarted(true);
    };

    const resetGame = () => {
        if (gameState.current.animationId) {
            cancelAnimationFrame(gameState.current.animationId);
            gameState.current.animationId = null;
        }
        setGameStarted(false);
        setGameFinished(false);
        setRankings([]);
        gameState.current.balls = [];
        gameState.current.finishedBalls = [];
    };

    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-gray-900 p-2 sm:p-4">
            {!gameStarted && (
                <div className="mb-4 sm:mb-6 bg-gray-800 p-4 sm:p-6 rounded-lg shadow-xl w-full max-w-md">
                    <h2 className="text-white text-xl sm:text-2xl font-bold mb-4 text-center">참가자 수 설정</h2>
                    <div className="flex items-center gap-3 sm:gap-4 mb-4 justify-center">
                        <label className="text-white text-base sm:text-lg">참가자:</label>
                        <input
                            type="number"
                            min="2"
                            max="10"
                            value={numParticipants}
                            onChange={(e) => setNumParticipants(parseInt(e.target.value) || 2)}
                            className="w-16 sm:w-20 px-2 sm:px-3 py-2 text-base sm:text-lg rounded border-2 border-yellow-500 bg-gray-700 text-white text-center"
                        />
                        <span className="text-white text-base sm:text-lg">명</span>
                    </div>
                    <button
                        onClick={startGame}
                        className="w-full bg-yellow-500 hover:bg-yellow-600 text-black font-bold py-2 sm:py-3 px-4 sm:px-6 rounded-lg text-lg sm:text-xl"
                    >
                        추첨 시작!
                    </button>
                </div>
            )}

            <div className="w-full max-w-[800px] overflow-x-auto">
                <canvas
                    ref={canvasRef}
                    width={800}
                    height={1250}
                    className="border-4 border-yellow-500 rounded-lg shadow-2xl w-full h-auto"
                    style={{ maxWidth: '100%', height: 'auto' }}
                />
            </div>

            {gameFinished && (
                <div className="mt-4 sm:mt-6 bg-gray-800 p-4 sm:p-6 rounded-lg shadow-xl w-full max-w-md">
                    <h2 className="text-white text-xl sm:text-2xl font-bold mb-4 text-center">🏆 추첨 결과 🏆</h2>
                    <div className="space-y-2 mb-4">
                        {rankings.map((id, index) => {
                            const ball = gameState.current.balls.find(b => b.id === id);
                            return (
                                <div key={id} className="flex items-center gap-3 bg-gray-700 p-2 sm:p-3 rounded">
                                    <span className="text-yellow-400 font-bold text-lg sm:text-xl w-8">{index + 1}위</span>
                                    <div
                                        className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border-2 border-white flex items-center justify-center font-bold text-sm"
                                        style={{ backgroundColor: ball?.color }}
                                    >
                                        {id}
                                    </div>
                                    <span className="text-white font-bold text-sm sm:text-base">참가자 {id}번</span>
                                </div>
                            );
                        })}
                    </div>
                    <button
                        onClick={resetGame}
                        className="w-full bg-yellow-500 hover:bg-yellow-600 text-black font-bold py-2 px-4 rounded-lg text-base sm:text-lg"
                    >
                        다시 추첨하기
                    </button>
                </div>
            )}

            {gameStarted && !gameFinished && (
                <div className="mt-3 sm:mt-4 text-white text-center space-y-1 sm:space-y-2 px-2">
                    <p className="text-sm sm:text-lg">🔴 빨간 막대: 회전하며 공을 튕겨냄</p>
                    <p className="text-sm sm:text-lg">🟢 초록 범퍼: 공을 강하게 밀어냄</p>
                    <p className="text-sm sm:text-lg">🟣 보라 플랫폼: 좌우로 움직이며 공을 받아냄</p>
                    <p className="text-sm sm:text-lg">🌀 포탈: 들어가면 다른 위치로 순간이동</p>
                    <p className="text-sm sm:text-lg">💨 파란 구역: 바람이 공을 밀어냄</p>
                </div>
            )}
        </div>
    );
};

export default PinballLottery;
