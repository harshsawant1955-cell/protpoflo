(function() {
    // 1. WebGL Fluid Background Shader
    const canvas = document.getElementById('shader-canvas');
    if (canvas) {
        function syncSize() {
            const w = window.innerWidth;
            const h = window.innerHeight;
            if (canvas.width !== w || canvas.height !== h) {
                canvas.width = w;
                canvas.height = h;
            }
        }
        window.addEventListener('resize', syncSize);
        syncSize();

        const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
        if (gl) {
            const vs = `
                attribute vec2 a_position;
                varying vec2 v_texCoord;
                void main() {
                    v_texCoord = a_position * 0.5 + 0.5;
                    gl_Position = vec4(a_position, 0.0, 1.0);
                }
            `;
            const fs = `
                precision highp float;
                varying vec2 v_texCoord;
                uniform float u_time;
                uniform vec2 u_resolution;
                uniform vec2 u_mouse;

                void main() {
                    vec2 uv = v_texCoord;
                    float time = u_time * 0.18;
                    
                    // Normalize mouse coordinate (y flipped in WebGL)
                    vec2 normMouse = u_mouse / u_resolution;
                    
                    // Create mouse repulsion warp
                    float dist = distance(uv, normMouse);
                    float influence = smoothstep(0.28, 0.0, dist);
                    vec2 warp = (uv - normMouse) * influence * 0.08;
                    vec2 warpedUv = uv + warp;
                    
                    // Obsidian Nexus Palette
                    vec3 colorBg = vec3(0.03, 0.06, 0.12);     // Deep midnight navy
                    vec3 colorGlow = vec3(0.08, 0.22, 0.52);   // Vibrant electric blue
                    vec3 colorDark = vec3(0.01, 0.02, 0.04);   // Darkest shadow
                    
                    // Procedural fluid noise based on warped UVs
                    float n = sin(warpedUv.x * 2.8 + time) * cos(warpedUv.y * 2.2 - time * 0.6);
                    n += sin(warpedUv.y * 4.5 - time * 0.9) * cos(warpedUv.x * 3.8 + time * 0.4);
                    n += sin((warpedUv.x + warpedUv.y) * 1.5 + time * 0.5);
                    
                    vec3 finalColor = mix(colorBg, colorGlow, n * 0.4 + 0.4);
                    
                    // Add subtle cursor hotspot glow
                    float cursorGlow = smoothstep(0.15, 0.0, dist) * 0.12;
                    finalColor += vec3(0.3, 0.5, 1.0) * cursorGlow;
                    
                    // Fade bottom slightly to black to blend with next section
                    finalColor = mix(finalColor, colorDark, uv.y * 0.75);
                    
                    gl_FragColor = vec4(finalColor, 1.0);
                }
            `;

            function compileShader(type, src) {
                const s = gl.createShader(type);
                gl.shaderSource(s, src);
                gl.compileShader(s);
                if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
                    console.error('Shader compilation error:', gl.getShaderInfoLog(s));
                }
                return s;
            }

            const prog = gl.createProgram();
            gl.attachShader(prog, compileShader(gl.VERTEX_SHADER, vs));
            gl.attachShader(prog, compileShader(gl.FRAGMENT_SHADER, fs));
            gl.linkProgram(prog);
            
            if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
                console.error('Program link error:', gl.getProgramInfoLog(prog));
            }

            gl.useProgram(prog);

            const buf = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, buf);
            gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
                -1, -1,
                 1, -1,
                -1,  1,
                 1,  1
            ]), gl.STATIC_DRAW);

            const pos = gl.getAttribLocation(prog, 'a_position');
            gl.enableVertexAttribArray(pos);
            gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);

            const uTime = gl.getUniformLocation(prog, 'u_time');
            const uRes = gl.getUniformLocation(prog, 'u_resolution');
            const uMouse = gl.getUniformLocation(prog, 'u_mouse');

            let mouse = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
            window.addEventListener('mousemove', (e) => {
                mouse.x = e.clientX;
                mouse.y = window.innerHeight - e.clientY; // flip Y for GL
            });

            function render(t) {
                gl.viewport(0, 0, canvas.width, canvas.height);
                if (uTime) gl.uniform1f(uTime, t * 0.001);
                if (uRes) gl.uniform2f(uRes, canvas.width, canvas.height);
                if (uMouse) gl.uniform2f(uMouse, mouse.x, mouse.y);
                gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
                requestAnimationFrame(render);
            }
            render(0);
        }
    }

    // 2. Glass Card Spotlight Hover Effect
    const glassCards = document.querySelectorAll('.glass-card');
    glassCards.forEach(card => {
        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            card.style.setProperty('--mouse-x', `${x}px`);
            card.style.setProperty('--mouse-y', `${y}px`);
        });
    });

    // 3. Scroll Reveal Intersection Observer
    const revealElements = document.querySelectorAll('.reveal-on-scroll');
    const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('revealed');
                
                // If it is the language stack container, animate the bars
                if (entry.target.id === 'certificates' || entry.target.querySelector('.progress-bar-custom')) {
                    animateProgressBars();
                }
                
                observer.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    });

    revealElements.forEach(el => revealObserver.observe(el));

    // 4. Animate Custom Progress Bars
    function animateProgressBars() {
        const progressBars = document.querySelectorAll('.progress-bar-custom');
        progressBars.forEach(bar => {
            const val = bar.getAttribute('data-value');
            bar.style.width = val + '%';
        });
    }

    // 5. Active Nav Highlighting on Scroll
    const sections = document.querySelectorAll('section');
    const navLinks = document.querySelectorAll('.nav-link-custom');
    
    window.addEventListener('scroll', () => {
        let current = '';
        sections.forEach(section => {
            const sectionTop = section.offsetTop;
            const sectionHeight = section.clientHeight;
            if (window.scrollY >= (sectionTop - 150)) {
                current = section.getAttribute('id');
            }
        });

        navLinks.forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('href') === `#${current}`) {
                link.classList.add('active');
            }
        });
    });

    // 6. Interactive Form Handling
    const form = document.querySelector('.contact-form');
    if (form) {
        const submitBtn = form.querySelector('.submit-btn');
        submitBtn.addEventListener('click', (e) => {
            e.preventDefault();
            
            // Simple validation
            const inputs = form.querySelectorAll('input, textarea');
            let valid = true;
            inputs.forEach(input => {
                if (!input.value.trim()) {
                    valid = false;
                    input.style.borderColor = '#ef4444';
                } else {
                    input.style.borderColor = 'rgba(255,255,255,0.1)';
                }
            });

            if (valid) {
                submitBtn.innerHTML = 'SENDING TRANSMISSION...';
                submitBtn.classList.add('opacity-70');
                submitBtn.disabled = true;
                
                setTimeout(() => {
                    submitBtn.innerHTML = 'TRANSMISSION SENT!';
                    submitBtn.classList.remove('btn-primary-custom', 'opacity-70');
                    submitBtn.classList.add('btn-success');
                    submitBtn.style.backgroundColor = '#16a34a';
                    submitBtn.style.boxShadow = '0 0 15px rgba(22, 163, 74, 0.4)';
                    
                    // Reset fields
                    inputs.forEach(input => input.value = '');
                }, 1600);
            }
        });
    }
})();
