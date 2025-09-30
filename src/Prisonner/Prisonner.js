import { useState } from "react";

class Result {
    constructor(game, result = 'unknown', deadPrisoner = null, attempts = 0) {
        this.game = game;
        this.result = result;
        this.deadPrisoner = deadPrisoner;
        this.attempts = attempts;
    }
}

class Prisonner {
    constructor(number) {
        this.number = number;
        this.pickNumber = null;
        this.isDead = false;
        this.chance = 0;
        this.active = true;
        this.isAlive = true;
        this.current = false;
        this.boxes = [];
    }
}

class Box {
    constructor(number) {
        this.number = number;
        this.containNumber = null;
        this.picked = false;
        this.prisoner = null;
        this.found = false;
    }
}

const Prisonners = () => { 
    const count = 100; // 100 Prisoner
    const chance = count / 2; // 50%
    const speed = 2; // speed of simulation
    const [prisonners, setPrisonners] = useState(Array.from({ length: count }, (_, i) => new Prisonner(i + 1)));
    const [boxes, setBoxes] = useState(Array.from({ length: count }, (_, i) => new Box(i + 1)));
    const [gameStatus, setGameStatus] = useState('idle'); // 'idle', 'playing', 'dead', 'winner'
    const [currentPrisonerIndex, setCurrentPrisonerIndex] = useState(0);
    const [simulationRunning, setSimulationRunning] = useState(false);
    const [simulationResults, setSimulationResults] = useState([]);
    const [simulationCount, setSimulationCount] = useState(10);

    const setBoxProperties = (boxNumber, properties) => {
        setBoxes(prevBoxes => prevBoxes.map(box => 
            box.number === boxNumber 
                ? { ...box, ...properties }
                : box
        ));
    };

    const setPrisonnerProperties = (prisonerNumber, properties) => {
        setPrisonners(prevPrisonners => prevPrisonners.map(p => 
            p.number === prisonerNumber 
                ? { ...p, ...properties }
                : p
        ));
    };

    // Start the simulation
    const assign = () => {
        // Create array of numbers 1 to count
        const numbers = Array.from({length: count}, (_, i) => i + 1);
        
        // Shuffle the numbers
        for (let i = numbers.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [numbers[i], numbers[j]] = [numbers[j], numbers[i]];
        }

          // Shuffle the numbers
        for (let i = numbers.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [numbers[i], numbers[j]] = [numbers[j], numbers[i]];
        }

          // Shuffle the numbers
        for (let i = numbers.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [numbers[i], numbers[j]] = [numbers[j], numbers[i]];
        }

        // Assign shuffled numbers to boxes
        const shuffled = boxes.map((box, i) => {
            box.containNumber = numbers[i];
            return box;
        });

        setBoxes(shuffled);
    }

    const restart = () => {
        setPrisonners(Array.from({ length: count }, (_, i) => new Prisonner(i + 1)));
        setBoxes(Array.from({ length: count }, (_, i) => new Box(i + 1)));
        setGameStatus('idle');
        setCurrentPrisonerIndex(0);
        assign();
    }

    // Runs multiple simulations of the prisoner game
    // numGames: number of simulations to run
    const runSimulation = async (numGames) => {
        // Reset simulation state
        setSimulationRunning(true);
        setSimulationResults([]);
        
        const results = [];
        
        // Run specified number of games
        for (let game = 0; game < numGames; game++) {
            // Reset game state for new game
            setPrisonners(Array.from({ length: count }, (_, i) => new Prisonner(i + 1)));
            setBoxes(Array.from({ length: count }, (_, i) => new Box(i + 1)));
            setGameStatus('idle');
            setCurrentPrisonerIndex(0);
            
            // Randomly assign numbers to boxes
            assign();
            
            // Wait for assignment to complete
            await new Promise(resolve => setTimeout(resolve, 100));
            
            // Track results for this game
            let gameResult = new Result(game + 1);
            let prisonerIndex = 0; 
            
            setGameStatus('playing');
            
            // Each prisoner takes their turn
            for (prisonerIndex = 0; prisonerIndex < count; prisonerIndex++) {
                setCurrentPrisonerIndex(prisonerIndex);
                
                const currentPrisoners = Array.from({ length: count }, (_, i) => new Prisonner(i + 1));
                
                // Reset box picked status while preserving other properties
                setBoxes(prevBoxes => prevBoxes.map(box => ({
                    ...box,
                    picked: false
                })));
                
                const prisoner = currentPrisoners[prisonerIndex];
                let attempts = 0;
                let found = false;
                
                // Set current prisoner properties
                setPrisonnerProperties(prisoner.number, {
                    current: true,
                    boxes: [],
                    chance: 0
                });
                
                // Prisoner keeps trying until they find their number or run out of chances
                while (attempts < chance && !found) {
                    // First box is prisoner's number, subsequent boxes are based on previous box's number
                    const boxNumber = attempts === 0 ? prisoner.number : prisoner.pickNumber;
                    
                    const currentBoxesState = boxes;
                    const pickedBox = currentBoxesState.find(box => box.number === boxNumber);
                    
                    if (pickedBox) {
                        // Mark box as picked
                        setBoxProperties(boxNumber, { picked: true });
                        
                        // Update prisoner's next pick and attempts
                        prisoner.pickNumber = pickedBox.containNumber;
                        attempts++;
                        
                        // Update prisoner's history
                        setPrisonnerProperties(prisoner.number, {
                            chance: attempts,
                            boxes: [...(prisoner.boxes || []), pickedBox]
                        });
                        
                        // Check if prisoner found their number
                        if (prisoner.number === pickedBox.containNumber) {
                            found = true;
                            // Mark box as found
                            setBoxes(prevBoxes => prevBoxes.map(box => 
                                box.number === boxNumber 
                                    ? { ...box, found: true, prisoner: prisoner }
                                    : box
                            ));
                            // Delay to show highlighting
                            await new Promise(resolve => setTimeout(resolve, 200));
                        }
                        
                        // Delay between attempts for animation
                        await new Promise(resolve => setTimeout(resolve, speed));
                    }
                }
                
                // If prisoner didn't find their number, game over
                if (!found) {
                    gameResult.result = 'lose';
                    gameResult.deadPrisoner = prisonerIndex + 1;
                    gameResult.attempts = attempts;
                    setGameStatus('dead');
                    break;
                }
                
                // If last prisoner found their number, victory
                if (prisonerIndex === count - 1) {
                    gameResult.result = 'win';
                    setGameStatus('winner');
                }
            }
            
            // Add game result and update display
            results.push(gameResult);
            setSimulationResults([...results]);
            
            // Delay between games
            await new Promise(resolve => setTimeout(resolve, 500));
        }
        
        setSimulationRunning(false);
    }

    const getSimulationStats = () => {
        if (simulationResults.length === 0) return null;
        
        const wins = simulationResults.filter(r => r.result === 'win').length;
        const losses = simulationResults.filter(r => r.result === 'lose').length;
        const winPercentage = ((wins / simulationResults.length) * 100).toFixed(2);
        const lossPercentage = ((losses / simulationResults.length) * 100).toFixed(2);
        
        return {
            total: simulationResults.length,
            wins,
            losses,
            winPercentage,
            lossPercentage
        };
    }


    return (
        <div style={styles.container}>
            {/* Game History Section */}
            <div style={styles.gameHistorySection}>
                {/* Game Status Message */}
                {gameStatus === 'dead' && (
                    <div style={{...styles.gameStatusContainer, ...styles.gameOverStatus}}>
                        <h2>💀 GAME OVER 💀</h2>
                        <p>Prisoner {currentPrisonerIndex + 1} died after {prisonners[currentPrisonerIndex]?.chance || 0} attempts!</p>
                    </div>
                )}

                {gameStatus === 'winner' && (
                    <div style={{...styles.gameStatusContainer, ...styles.winnerStatus}}>
                        <h2>🎉 ALL PRISONERS SURVIVED! 🎉</h2>
                        <p>All 100 prisoners successfully found their numbers!</p>
                    </div>
                )}

                {gameStatus === 'playing' && (
                    <div style={{...styles.gameStatusContainer, ...styles.playingStatus}}>
                        <h3>🎮 GAME IN PROGRESS</h3>
                        <p>Prisoner {currentPrisonerIndex + 1} is currently playing...</p>
                    </div>
                )}
                
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <div style={styles.boxesGrid}>
                        {boxes.map((box) => (
                            <div 
                                key={box.number} 
                                style={{ 
                                    ...styles.box,
                                    ...(box.picked ? styles.boxPicked : (box.found ? styles.boxFound : styles.boxUnpicked))
                                }}
                            >
                                <div style={styles.boxContent}>
                                    <div style={styles.boxLabel}>Box {box.number}</div>
                                    {box.picked && <div style={styles.boxLabel}>Contains: {box.containNumber}</div>}
                                    {box.prisoner && <div style={styles.boxLabel}>P{box.prisoner.number}</div>}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {(gameStatus === 'dead' || gameStatus === 'winner') && (
                    <div style={{ textAlign: 'center' }}>
                        <button onClick={restart} style={styles.restartButton}>
                            Restart Game
                        </button>
                    </div>
                )}
            </div>

            {/* Simulation Section */}
            <div style={styles.simulationSection}>
                <h2 style={styles.simulationHeader}>
                    🎲 Simulation
                </h2>
                
                <div style={styles.simulationControls}>
                    <label style={styles.simulationLabel}>Number of games:</label>
                    <input 
                        type="number" 
                        value={simulationCount} 
                        onChange={(e) => setSimulationCount(parseInt(e.target.value) || 10)}
                        min="1"
                        max="1000"
                        style={styles.simulationInput}
                        disabled={simulationRunning}
                    />
                    <button 
                        onClick={() => runSimulation(simulationCount)}
                        disabled={simulationRunning}
                        style={{ 
                            ...styles.simulationButton,
                            ...(simulationRunning ? styles.simulationButtonDisabled : styles.simulationButtonEnabled)
                        }}
                    >
                        {simulationRunning ? `Running Game ${simulationResults.length + 1}/${simulationCount}...` : 'Run Simulation'}
                    </button>
                </div>

                {/* Simulation Results */}
                {simulationResults.length > 0 && (
                    <div style={styles.resultsContainer}>
                        <h4 style={styles.resultsHeader}>📊 Results:</h4>
                        {(() => {
                            const stats = getSimulationStats();
                            if (!stats) return null;
                            
                            return (
                                <div style={styles.statsGrid}>
                                    <div style={{...styles.statCard, ...styles.statCardWin}}>
                                        <div style={styles.statValue}>
                                            {stats.winPercentage}%
                                        </div>
                                        <div style={styles.statLabel}>Win Rate</div>
                                    </div>
                                    <div style={{...styles.statCard, ...styles.statCardLoss}}>
                                        <div style={styles.statValue}>
                                            {stats.lossPercentage}%
                                        </div>
                                        <div style={styles.statLabel}>Loss Rate</div>
                                    </div>
                                    <div style={{...styles.statCard, ...styles.statCardWins}}>
                                        <div style={styles.statValue}>
                                            {stats.wins}/{stats.total}
                                        </div>
                                        <div style={styles.statLabel}>Wins</div>
                                    </div>
                                    <div style={{...styles.statCard, ...styles.statCardLosses}}>
                                        <div style={styles.statValue}>
                                            {stats.losses}/{stats.total}
                                        </div>
                                        <div style={styles.statLabel}>Losses</div>
                                    </div>
                                </div>
                            );
                        })()}
                        
                        {/* Recent Games */}
                        <div style={styles.recentGamesContainer}>
                            <h5 style={styles.recentGamesHeader}>Recent Games:</h5>
                            <div style={styles.recentGamesGrid}>
                                {simulationResults.slice(-10).map((result, index) => (
                                    <div key={index} style={{ 
                                        ...styles.gameResultCard,
                                        ...(result.result === 'win' ? styles.gameResultWin : styles.gameResultLose)
                                    }}>
                                        <strong>Game {result.game}:</strong> {result.result === 'win' ? '✅ WIN' : `❌ LOSE (Prisoner ${result.deadPrisoner} died after ${result.attempts} attempts)`}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}

   const styles = {
    container: {
        padding: '20px',
        maxWidth: '1200px',
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '20px'
    },
    gameHistorySection: {
        marginBottom: '30px',
        padding: '20px',
        backgroundColor: '#f5f5f5',
        borderRadius: '10px',
        border: '2px solid #333'
    },
    sectionHeader: {
        marginBottom: '20px',
        color: '#333',
        borderBottom: '3px solid #333',
        paddingBottom: '10px'
    },
    simulationSection: {
        padding: '20px',
        backgroundColor: '#f5f5f5',
        borderRadius: '10px',
        border: '2px solid #333'
    },
    simulationHeader: {
        marginBottom: '20px',
        color: '#333',
        borderBottom: '3px solid #333',
        paddingBottom: '10px'
    },
    gameStatusContainer: {
        marginBottom: '20px',
        padding: '15px',
        borderRadius: '5px',
        fontWeight: 'bold',
        textAlign: 'center'
    },
    gameOverStatus: {
        backgroundColor: '#ff6b6b',
        border: '2px solid #333',
        color: '#333'
    },
    winnerStatus: {
        backgroundColor: '#51cf66',
        border: '2px solid #333',
        color: '#333'
    },
    playingStatus: {
        backgroundColor: '#74c0fc',
        border: '2px solid #333',
        color: '#333'
    },
    boxesGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(10, 1fr)',
        gap: '5px',
        maxWidth: '1000px',
        marginBottom: '20px',
        justifyContent: 'center',
        alignItems: 'center'
    },
    box: {
        width: '50px',
        height: '50px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        border: '2px solid #333',
        borderRadius: '5px',
        fontWeight: 'bold'
    },
    boxContent: {
        textAlign: 'center'
    },
    boxLabel: {
        fontSize: '8px'
    },
    restartButton: {
        padding: '10px 20px',
        backgroundColor: '#333',
        color: 'white',
        border: 'none',
        borderRadius: '5px',
        cursor: 'pointer',
        fontSize: '16px'
    },
    simulationControls: {
        marginBottom: '15px',
        display: 'flex',
        alignItems: 'center',
        gap: '10px'
    },
    simulationLabel: {
        fontWeight: 'bold',
        color: '#333'
    },
    simulationInput: {
        padding: '5px',
        width: '80px',
        border: '1px solid #333',
        borderRadius: '3px'
    },
    simulationButton: {
        padding: '10px 20px',
        color: 'white',
        border: 'none',
        borderRadius: '5px',
        fontSize: '16px'
    },
    simulationButtonEnabled: {
        backgroundColor: '#333',
        cursor: 'pointer'
    },
    simulationButtonDisabled: {
        backgroundColor: '#ccc',
        cursor: 'not-allowed'
    },
    resultsContainer: {
        marginTop: '15px'
    },
    resultsHeader: {
        marginBottom: '10px',
        color: '#333'
    },
    statsGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
        gap: '10px',
        marginBottom: '15px'
    },
    statCard: {
        padding: '10px',
        borderRadius: '5px',
        textAlign: 'center',
        border: '1px solid #333'
    },
    statCardWin: {
        backgroundColor: '#51cf66'
    },
    statCardLoss: {
        backgroundColor: '#ff6b6b'
    },
    statCardWins: {
        backgroundColor: '#74c0fc'
    },
    statCardLosses: {
        backgroundColor: '#ffd43b'
    },
    statValue: {
        fontSize: '24px',
        fontWeight: 'bold',
        color: '#333'
    },
    statLabel: {
        fontSize: '12px',
        color: '#333'
    },
    recentGamesContainer: {
        maxHeight: '200px',
        overflowY: 'auto'
    },
    recentGamesHeader: {
        marginBottom: '10px',
        color: '#333'
    },
    recentGamesGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
        gap: '5px'
    },
    gameResultCard: {
        padding: '8px',
        borderRadius: '3px',
        fontSize: '12px',
        border: '1px solid #333'
    },
    gameResultWin: {
        backgroundColor: '#51cf66'
    },
    gameResultLose: {
        backgroundColor: '#ff6b6b'
    },
    boxPicked: {
        color: '#333',
        border: '2px solid #ff6b6b',
        backgroundColor: '#ff6b6b'
    },
    boxFound: {
        color: '#333',
        border: '2px solid #ffd43b',
        backgroundColor: '#ffd43b'
    },
    boxUnpicked: {
        color: '#333',
        border: '2px solid #51cf66',
        backgroundColor: '#51cf66'
    }
    };

export default Prisonners;