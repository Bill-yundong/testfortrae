// 初始化场景、相机和渲染器
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.getElementById('container').appendChild(renderer.domElement);

// 添加轨道控制
const controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;

// 设置相机位置
camera.position.set(0, 50, 100);

// 添加光源
const ambientLight = new THREE.AmbientLight(0x404040);
scene.add(ambientLight);

// 创建太阳
const sunGeometry = new THREE.SphereGeometry(15, 32, 32);
const sunMaterial = new THREE.MeshBasicMaterial({ color: 0xffff00 });
const sun = new THREE.Mesh(sunGeometry, sunMaterial);
scene.add(sun);

// 创建地球轨道
const orbitGeometry = new THREE.RingGeometry(50, 51, 64);
const orbitMaterial = new THREE.MeshBasicMaterial({ color: 0x333333, side: THREE.DoubleSide });
const orbit = new THREE.Mesh(orbitGeometry, orbitMaterial);
orbit.rotation.x = Math.PI / 2;
scene.add(orbit);

// 创建地球
const earthGeometry = new THREE.SphereGeometry(5, 32, 32);
// 使用纹理加载器加载地球纹理
const textureLoader = new THREE.TextureLoader();
const earthTexture = textureLoader.load('https://threejs.org/examples/textures/land_ocean_ice_cloud_2048.jpg');
const earthMaterial = new THREE.MeshPhongMaterial({ map: earthTexture });
const earth = new THREE.Mesh(earthGeometry, earthMaterial);
scene.add(earth);

// 创建地球自转轴（倾斜23.5度）
earth.rotation.x = 23.5 * Math.PI / 180;

// 创建月球
const moonGeometry = new THREE.SphereGeometry(1, 16, 16);
const moonMaterial = new THREE.MeshPhongMaterial({ color: 0xcccccc });
const moon = new THREE.Mesh(moonGeometry, moonMaterial);
scene.add(moon);

// 创建光源（模拟太阳光照）
const directionalLight = new THREE.DirectionalLight(0xffffff, 1.5);
directionalLight.position.set(0, 0, 0); // 光源位置在太阳中心
scene.add(directionalLight);

// 时间轴控制
const timeline = document.getElementById('timeline');
const dateDisplay = document.getElementById('date-display');
const seasonDisplay = document.getElementById('season');
const sunPositionDisplay = document.getElementById('sun-position');
const dayNightDisplay = document.getElementById('day-night');

// 季节和日期数据
const seasons = [
    { day: 0, name: '春分', date: '3月21日', sunPosition: '赤道', dayNight: '昼夜等长' },
    { day: 91, name: '夏至', date: '6月22日', sunPosition: '北回归线', dayNight: '北半球昼最长，南半球夜最长' },
    { day: 182, name: '秋分', date: '9月23日', sunPosition: '赤道', dayNight: '昼夜等长' },
    { day: 273, name: '冬至', date: '12月22日', sunPosition: '南回归线', dayNight: '北半球夜最长，南半球昼最长' }
];

// 更新地球位置和相关信息
function updateEarthPosition(day) {
    // 计算地球在轨道上的位置（0-365天）
    const angle = (day / 365) * Math.PI * 2;
    const radius = 60;
    
    // 更新地球位置
    earth.position.x = Math.cos(angle) * radius;
    earth.position.z = Math.sin(angle) * radius;
    
    // 更新月球位置（绕地球公转）
    const moonAngle = (day / 28) * Math.PI * 2;
    const moonDistance = 8;
    moon.position.x = earth.position.x + Math.cos(moonAngle) * moonDistance;
    moon.position.z = earth.position.z + Math.sin(moonAngle) * moonDistance;
    moon.position.y = earth.position.y;
    
    // 更新地球自转
    earth.rotation.y += 0.01;
    
    // 更新光源位置（始终指向太阳）
    directionalLight.position.set(earth.position.x * -1, 0, earth.position.z * -1);
    
    // 更新季节和日期信息
    let currentSeason = seasons[0];
    for (let i = 1; i < seasons.length; i++) {
        if (day >= seasons[i].day) {
            currentSeason = seasons[i];
        }
    }
    
    // 计算具体日期
    let date = '';
    if (day < 91) {
        // 春季
        date = `3月${21 + Math.round((day / 91) * 31)}日`;
    } else if (day < 182) {
        // 夏季
        date = `6月${22 + Math.round(((day - 91) / 91) * 31)}日`;
    } else if (day < 273) {
        // 秋季
        date = `9月${23 + Math.round(((day - 182) / 91) * 30)}日`;
    } else {
        // 冬季
        date = `12月${22 + Math.round(((day - 273) / 92) * 31)}日`;
    }
    
    // 更新显示信息
    dateDisplay.textContent = `${date} (${currentSeason.name})`;
    seasonDisplay.textContent = currentSeason.name;
    sunPositionDisplay.textContent = currentSeason.sunPosition;
    dayNightDisplay.textContent = currentSeason.dayNight;
}

// 时间轴事件监听
timeline.addEventListener('input', function() {
    const day = parseInt(this.value);
    updateEarthPosition(day);
});

// 窗口大小调整
window.addEventListener('resize', function() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// 动画循环
function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
}

// 初始化地球位置
updateEarthPosition(0);

// 开始动画
animate();