class EarthOrbitSimulation {
    constructor() {
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.sun = null;
        this.earth = null;
        this.sunLight = null;
        this.orbitPath = null;
        this.dayOfYear = 0;
        this.simulationSpeed = 1;
        this.isAnimating = true;
        
        this.init();
        this.animate();
    }
    
    init() {
        this.createScene();
        this.createCamera();
        this.createRenderer();
        this.createSun();
        this.createEarth();
        this.createOrbitPath();
        this.createSunLight();
        this.setupControls();
        this.setupEventListeners();
    }
    
    createScene() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x000011);
        
        // Add stars background
        this.createStars();
    }
    
    createCamera() {
        this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.camera.position.set(0, 0, 15);
    }
    
    createRenderer() {
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        document.getElementById('container').appendChild(this.renderer.domElement);
    }
    
    createStars() {
        const starGeometry = new THREE.BufferGeometry();
        const starCount = 5000;
        const positions = new Float32Array(starCount * 3);
        
        for (let i = 0; i < starCount * 3; i += 3) {
            positions[i] = (Math.random() - 0.5) * 2000;
            positions[i + 1] = (Math.random() - 0.5) * 2000;
            positions[i + 2] = (Math.random() - 0.5) * 2000;
        }
        
        starGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        
        const starMaterial = new THREE.PointsMaterial({
            color: 0xFFFFFF,
            size: 1,
            sizeAttenuation: true
        });
        
        const stars = new THREE.Points(starGeometry, starMaterial);
        this.scene.add(stars);
    }
    
    createSun() {
        const sunGeometry = new THREE.SphereGeometry(2, 32, 32);
        const sunMaterial = new THREE.MeshBasicMaterial({
            color: 0xFFFF00,
            emissive: 0xFFA500,
            emissiveIntensity: 0.8
        });
        
        this.sun = new THREE.Mesh(sunGeometry, sunMaterial);
        this.sun.position.set(0, 0, 0);
        this.scene.add(this.sun);
        
        // Add sun glow effect
        const glowGeometry = new THREE.SphereGeometry(2.2, 32, 32);
        const glowMaterial = new THREE.MeshBasicMaterial({
            color: 0xFF4500,
            transparent: true,
            opacity: 0.3
        });
        
        const sunGlow = new THREE.Mesh(glowGeometry, glowMaterial);
        this.sun.add(sunGlow);
    }
    
    createEarth() {
        const earthGeometry = new THREE.SphereGeometry(0.5, 32, 32);
        
        // Create Earth material with day/night effect
        const earthMaterial = new THREE.MeshPhongMaterial({
            color: 0x1E90FF,
            specular: 0x222222,
            shininess: 30
        });
        
        this.earth = new THREE.Mesh(earthGeometry, earthMaterial);
        this.earth.castShadow = true;
        this.earth.receiveShadow = true;
        
        // Add Earth's axis tilt (23.5 degrees)
        this.earth.rotation.x = THREE.MathUtils.degToRad(23.5);
        
        // Add day/night indicator
        this.createDayNightIndicator();
        
        this.scene.add(this.earth);
    }
    
    createDayNightIndicator() {
        // Create a line to show day/night division
        const dayNightGeometry = new THREE.BufferGeometry();
        const vertices = new Float32Array([
            0, 0.6, 0,   // top
            0, -0.6, 0   // bottom
        ]);
        dayNightGeometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
        
        const dayNightMaterial = new THREE.LineBasicMaterial({ 
            color: 0xFFFFFF, 
            transparent: true, 
            opacity: 0.5 
        });
        
        const dayNightLine = new THREE.Line(dayNightGeometry, dayNightMaterial);
        this.earth.add(dayNightLine);
    }
    
    createOrbitPath() {
        const orbitGeometry = new THREE.BufferGeometry();
        const points = [];
        const radius = 8;
        
        for (let i = 0; i <= 360; i++) {
            const angle = THREE.MathUtils.degToRad(i);
            points.push(new THREE.Vector3(
                Math.cos(angle) * radius,
                0,
                Math.sin(angle) * radius
            ));
        }
        
        orbitGeometry.setFromPoints(points);
        
        const orbitMaterial = new THREE.LineBasicMaterial({
            color: 0x4444FF,
            transparent: true,
            opacity: 0.3
        });
        
        this.orbitPath = new THREE.Line(orbitGeometry, orbitMaterial);
        this.scene.add(this.orbitPath);
    }
    
    createSunLight() {
        this.sunLight = new THREE.DirectionalLight(0xFFFFFF, 1);
        this.sunLight.position.set(0, 0, 0);
        this.sunLight.castShadow = true;
        this.sunLight.shadow.mapSize.width = 2048;
        this.sunLight.shadow.mapSize.height = 2048;
        this.scene.add(this.sunLight);
    }
    
    setupControls() {
        this.timeSlider = document.getElementById('time-slider');
        this.speedSlider = document.getElementById('speed-slider');
        this.dayDisplay = document.getElementById('day-display');
        this.speedDisplay = document.getElementById('speed-display');
        this.seasonDisplay = document.getElementById('season-display');
        this.timeDisplay = document.getElementById('time-display');
        
        this.timeSlider.addEventListener('input', (e) => {
            this.dayOfYear = parseInt(e.target.value);
            this.updateEarthPosition();
            this.updateDisplay();
        });
        
        this.speedSlider.addEventListener('input', (e) => {
            this.simulationSpeed = parseInt(e.target.value);
            this.speedDisplay.textContent = this.simulationSpeed + 'x';
        });
    }
    
    setupEventListeners() {
        window.addEventListener('resize', () => this.onWindowResize());
        
        // Add mouse controls for camera rotation
        let isMouseDown = false;
        let previousMousePosition = { x: 0, y: 0 };
        
        this.renderer.domElement.addEventListener('mousedown', (e) => {
            isMouseDown = true;
            previousMousePosition = { x: e.clientX, y: e.clientY };
        });
        
        window.addEventListener('mouseup', () => {
            isMouseDown = false;
        });
        
        window.addEventListener('mousemove', (e) => {
            if (!isMouseDown) return;
            
            const deltaMove = {
                x: e.clientX - previousMousePosition.x,
                y: e.clientY - previousMousePosition.y
            };
            
            this.camera.position.x -= deltaMove.x * 0.01;
            this.camera.position.y += deltaMove.y * 0.01;
            
            this.camera.lookAt(0, 0, 0);
            previousMousePosition = { x: e.clientX, y: e.clientY };
        });
        
        // Add zoom with mouse wheel
        this.renderer.domElement.addEventListener('wheel', (e) => {
            e.preventDefault();
            const zoomIntensity = 0.1;
            this.camera.position.z += e.deltaY * zoomIntensity;
            this.camera.position.z = Math.max(5, Math.min(50, this.camera.position.z));
        });
    }
    
    updateEarthPosition() {
        const angle = (this.dayOfYear / 365) * Math.PI * 2;
        const orbitRadius = 8;
        
        // Earth's elliptical orbit (simplified)
        const x = Math.cos(angle) * orbitRadius;
        const z = Math.sin(angle) * orbitRadius;
        
        this.earth.position.set(x, 0, z);
        
        // Update sunlight direction
        this.sunLight.position.copy(this.earth.position);
        this.sunLight.lookAt(0, 0, 0);
        
        // Earth's rotation (day/night cycle)
        const rotationAngle = (this.dayOfYear * 365.25 / 365) * Math.PI * 2;
        this.earth.rotation.y = rotationAngle;
    }
    
    getSeasonInfo() {
        const seasons = [
            { name: '春分', start: 80, end: 172, sunAngle: 0, dayLength: '昼夜等长' },
            { name: '夏至', start: 172, end: 266, sunAngle: 23.5, dayLength: '昼长夜短' },
            { name: '秋分', start: 266, end: 355, sunAngle: 0, dayLength: '昼夜等长' },
            { name: '冬至', start: 355, end: 80, sunAngle: -23.5, dayLength: '昼短夜长' }
        ];
        
        for (const season of seasons) {
            if (season.start <= season.end) {
                if (this.dayOfYear >= season.start && this.dayOfYear < season.end) {
                    return season;
                }
            } else {
                if (this.dayOfYear >= season.start || this.dayOfYear < season.end) {
                    return season;
                }
            }
        }
        
        return seasons[0];
    }
    
    getSunPosition() {
        const season = this.getSeasonInfo();
        let sunPosition = '赤道';
        
        if (season.sunAngle > 0) {
            sunPosition = `北纬 ${season.sunAngle}°`;
        } else if (season.sunAngle < 0) {
            sunPosition = `南纬 ${Math.abs(season.sunAngle)}°`;
        }
        
        return sunPosition;
    }
    
    updateDisplay() {
        const season = this.getSeasonInfo();
        const sunPosition = this.getSunPosition();
        
        this.dayDisplay.textContent = `第 ${this.dayOfYear} 天`;
        this.seasonDisplay.textContent = season.name;
        this.timeDisplay.textContent = `太阳直射点: ${sunPosition} | ${season.dayLength}`;
        
        // Update colors based on season
        const seasonColors = {
            '春分': '#90EE90',
            '夏至': '#FFA500',
            '秋分': '#FFD700',
            '冬至': '#87CEEB'
        };
        
        this.seasonDisplay.style.color = seasonColors[season.name] || '#FFFFFF';
    }
    
    animate() {
        requestAnimationFrame(() => this.animate());
        
        if (this.isAnimating) {
            this.dayOfYear = (this.dayOfYear + this.simulationSpeed) % 365;
            this.timeSlider.value = this.dayOfYear;
            this.updateEarthPosition();
            this.updateDisplay();
        }
        
        // Sun rotation
        this.sun.rotation.y += 0.001;
        
        this.renderer.render(this.scene, this.camera);
    }
    
    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }
}

// Initialize the simulation when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new EarthOrbitSimulation();
});