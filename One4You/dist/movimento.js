(() => {
  const movimentoReduzido = matchMedia('(prefers-reduced-motion: reduce)');
  if (movimentoReduzido.matches) return;

  const capa = document.querySelector('.hero');
  const cursor = document.querySelector('.cursor');
  const alvosDeEntrada = document.querySelectorAll('[data-reveal]');
  const ponteiroFino = matchMedia('(hover: hover) and (pointer: fine)');
  const animacaoDeEntrada = document.querySelector('.intro-screen');
  const entrada = { duration: 650, easing: 'cubic-bezier(.22,.75,.25,1)', fill: 'both' };

  animacaoDeEntrada.addEventListener('animationend', () => {
    document.documentElement.classList.remove('entrada');
  }, { once: true });

  document.querySelectorAll('.line > *').forEach((linha, indice) => {
    linha.animate([
      { transform: 'translateY(107%)' },
      { transform: 'translateY(0)' },
    ], { ...entrada, delay: 280 + indice * 105 });
  });

  const entradas = new IntersectionObserver(registros => {
    for (const registro of registros) {
      if (!registro.isIntersecting) continue;
      registro.target.animate([
        { clipPath: 'inset(0 0 12% 0)', opacity: .45, transform: 'translateY(14px)' },
        { clipPath: 'inset(0)', opacity: 1, transform: 'translateY(0)' },
      ], entrada);
      entradas.unobserve(registro.target);
    }
  }, { threshold: .15 });

  for (const alvo of alvosDeEntrada) entradas.observe(alvo);

  function prepararPonteiro() {
    if (!ponteiroFino.matches) return;

    let cartaoAtual;
    let botaoAtual;
    let quadro;
    function limparCartao() {
      if (!cartaoAtual) return;
      cartaoAtual.removeAttribute('data-tilt');
      cartaoAtual.style.removeProperty('--rx');
      cartaoAtual.style.removeProperty('--ry');
      cartaoAtual = null;
    }
    function limparBotao() {
      if (botaoAtual) botaoAtual.style.removeProperty('translate');
      botaoAtual = null;
    }

    window.addEventListener('pointermove', evento => {
      if (evento.pointerType !== 'mouse' || movimentoReduzido.matches) return;
      cancelAnimationFrame(quadro);
      quadro = requestAnimationFrame(() => {
        if (!evento.target.isConnected) return;
        const alvo = evento.target.closest('a, button');
        cursor.style.transform = `translate3d(${evento.clientX + 11}px,${evento.clientY + 11}px,0)`;
        cursor.classList.toggle('visible', !evento.target.closest('dialog'));
        cursor.classList.toggle('action', Boolean(alvo));

        const cartao = evento.target.closest('.card');
        if (cartao !== cartaoAtual) limparCartao();
        if (cartao) {
          cartaoAtual = cartao;
          const limites = cartao.firstElementChild.getBoundingClientRect();
          const x = Math.min(1, Math.max(0, (evento.clientX - limites.left) / limites.width));
          const y = Math.min(1, Math.max(0, (evento.clientY - cartao.getBoundingClientRect().top) / cartao.offsetHeight));
          cartao.dataset.tilt = '';
          cartao.style.setProperty('--rx', (2 - 4 * y) + 'deg');
          cartao.style.setProperty('--ry', (4 * x - 2) + 'deg');
          cartao.style.setProperty('--sx', 100 * x + '%');
          cartao.style.setProperty('--sy', 100 * y + '%');
        }

        const botao = evento.target.closest('[data-magnet]');
        if (botao !== botaoAtual) limparBotao();
        if (botao) {
          botaoAtual = botao;
          const limites = botao.getBoundingClientRect();
          const x = (evento.clientX - limites.left - limites.width / 2) * .075;
          const y = (evento.clientY - limites.top - limites.height / 2) * .11;
          botao.style.translate = x + 'px ' + y + 'px';
        }
      });
    }, { passive: true });

    document.documentElement.addEventListener('pointerleave', () => {
      cancelAnimationFrame(quadro);
      limparCartao();
      limparBotao();
      cursor.classList.remove('visible');
    });
  }

  function prepararLuz() {
    if (!ponteiroFino.matches || navigator.connection?.saveData) return;
    const canvas = document.querySelector('#luz');
    const intro = canvas.parentElement;
    capa.addEventListener('pointermove', evento => {
      if (intro.hasAttribute('data-webgl') || movimentoReduzido.matches) return;
      const limites = intro.getBoundingClientRect();
      intro.style.setProperty('--light-x', 100 * (evento.clientX - limites.left) / limites.width + '%');
      intro.style.setProperty('--light-y', 100 * (evento.clientY - limites.top) / limites.height + '%');
    }, { passive: true });
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
    if (!gl) return;

    const criarShader = (tipo, fonte) => {
      const shader = gl.createShader(tipo);
      gl.shaderSource(shader, fonte);
      gl.compileShader(shader);
      return shader;
    };

    const vertice = criarShader(gl.VERTEX_SHADER, `
      attribute vec2 posicao;
      varying vec2 uv;
      void main() {
        uv = posicao * .5 + .5;
        gl_Position = vec4(posicao, 0., 1.);
      }
    `);
    const fragmento = criarShader(gl.FRAGMENT_SHADER, `
      precision mediump float;
      varying vec2 uv;
      uniform vec2 ponteiro;
      uniform float rolagem;
      void main() {
        vec2 p = uv - ponteiro * .40 - vec2(.30, .26 + rolagem * .18);
        float luz = exp(-4.5 * dot(p, p));
        float gran = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 4375.5);
        float contorno = smoothstep(0., .13, uv.x) * (1. - smoothstep(.84, 1., uv.x))
          * smoothstep(0., .15, uv.y) * (1. - smoothstep(.85, 1., uv.y));
        float opacidade = luz * contorno * .16;
        vec3 cor = vec3(.08 + gran * .025, .26 + gran * .025, .52);
        // Match the browser compositor's premultiplied-alpha canvas format.
        gl_FragColor = vec4(cor * opacidade, opacidade);
      }
    `);

    const programa = gl.createProgram();
    gl.attachShader(programa, vertice);
    gl.attachShader(programa, fragmento);
    gl.linkProgram(programa);
    if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) return;
    intro.dataset.webgl = '';
    canvas.addEventListener('webglcontextlost', () => {
      intro.removeAttribute('data-webgl');
    });
    gl.useProgram(programa);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const posicao = gl.getAttribLocation(programa, 'posicao');
    gl.enableVertexAttribArray(posicao);
    gl.vertexAttribPointer(posicao, 2, gl.FLOAT, false, 0, 0);
    const ponteiro = gl.getUniformLocation(programa, 'ponteiro');
    const rolagem = gl.getUniformLocation(programa, 'rolagem');
    let x = .5;
    let y = .5;
    let quadro;

    function desenhar() {
      if (quadro || movimentoReduzido.matches) return;
      quadro = requestAnimationFrame(() => {
        quadro = null;
        const topo = capa.getBoundingClientRect().top;
        if (topo + capa.offsetHeight < 0) return;
        gl.uniform2f(ponteiro, x, y);
        gl.uniform1f(rolagem, Math.min(1, Math.max(0, -topo / capa.offsetHeight)));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      });
    }

    new ResizeObserver(() => {
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * .7));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * .7));
      gl.viewport(0, 0, canvas.width, canvas.height);
      desenhar();
    }).observe(canvas);
    capa.addEventListener('pointermove', evento => {
      const limites = capa.getBoundingClientRect();
      x = (evento.clientX - limites.left) / limites.width;
      y = 1 - (evento.clientY - limites.top) / limites.height;
      desenhar();
    }, { passive: true });
    window.addEventListener('scroll', desenhar, { passive: true });
  }

  async function prepararRolagem() {
    if (!ponteiroFino.matches || navigator.connection?.saveData) return;
    try {
      const [lenis, biblioteca, gatilhos] = await Promise.all([
        import('https://cdn.jsdelivr.net/npm/lenis@1.3.11/+esm'),
        import('https://cdn.jsdelivr.net/npm/gsap@3.13.0/+esm'),
        import('https://cdn.jsdelivr.net/npm/gsap@3.13.0/ScrollTrigger.js/+esm'),
      ]);
      if (movimentoReduzido.matches) return;
      const Lenis = lenis.default;
      const gsap = biblioteca.gsap;
      const ScrollTrigger = gatilhos.ScrollTrigger;
      gsap.registerPlugin(ScrollTrigger);
      const rolagem = new Lenis({
        duration: .95,
        anchors: { offset: -20 },
        prevent: elemento => elemento.closest('dialog') !== null,
      });
      const atualizar = tempo => rolagem.raf(tempo * 1000);
      rolagem.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(atualizar);

      const quadro = gsap.to('.hero-shot', {
        y: -23,
        ease: 'none',
        scrollTrigger: { trigger: capa, start: 'top top', end: 'bottom top', scrub: true },
      });
      movimentoReduzido.addEventListener('change', () => {
        quadro.scrollTrigger.kill();
        quadro.revert();
        gsap.ticker.remove(atualizar);
        rolagem.destroy();
      }, { once: true });
    } catch {
      // Native smooth scrolling and sticky positioning remain available.
    }
  }

  prepararPonteiro();
  prepararLuz();
  prepararRolagem();
})();
