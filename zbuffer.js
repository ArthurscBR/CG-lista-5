(() => {
  const grid = document.querySelector('#pixelGrid');
  if (!grid) return;
  const columns = 16;
  const rows = 12;
  const pixels = [];
  let selectedColor = '#e46d58';
  let painting = false;
  let lastPainted = null;

  for (let i = 0; i < columns * rows; i++) {
    const pixel = document.createElement('button');
    pixel.className = 'pixel';
    pixel.type = 'button';
    pixel.setAttribute('role', 'gridcell');
    pixel.setAttribute('aria-label', `Pixel ${i + 1}, vazio`);
    pixel.dataset.index = i;
    const zLabel = document.createElement('span');
    zLabel.className = 'pixel-z';
    pixel.append(zLabel);
    grid.append(pixel);
    pixels.push({ element: pixel, depth: Infinity, color: null });
  }

  const valueInput = document.querySelector('#zValue');
  const output = document.querySelector('#zValueOutput');
  const zToggle = document.querySelector('#zTestToggle');
  const status = document.querySelector('#zStatusText');

  function paint(pixel) {
    const depth = Number(valueInput.value);
    const entry = pixels[Number(pixel.dataset.index)];
    if (zToggle.checked && depth >= entry.depth) {
      status.textContent = `Pixel preservado: Z ${depth} não é menor que o valor atual ${entry.depth}.`;
      return;
    }
    entry.depth = depth;
    entry.color = selectedColor;
    pixel.classList.add('filled');
    pixel.style.setProperty('--pixel-color', selectedColor);
    pixel.dataset.depth = depth;
    pixel.querySelector('.pixel-z').textContent = `Z ${depth}`;
    pixel.setAttribute('aria-label', `Pixel ${Number(pixel.dataset.index) + 1}, cor selecionada, profundidade Z ${depth}`);
    status.textContent = zToggle.checked
      ? `Pixel atualizado: Z ${depth} é o novo valor mais próximo nesta posição.`
      : `Pixel atualizado sem teste: a última cor aplicada fica visível, Z ${depth}.`;
    updateCount();
  }

  function updateCount() {
    const count = pixels.filter(pixel => pixel.color !== null).length;
    document.querySelector('#pixelCount').textContent = `${count} ${count === 1 ? 'pixel preenchido' : 'pixels preenchidos'}`;
  }

  grid.addEventListener('pointerdown', event => {
    const pixel = event.target.closest('.pixel');
    if (!pixel) return;
    event.preventDefault();
    painting = true;
    lastPainted = pixel;
    paint(pixel);
    grid.setPointerCapture?.(event.pointerId);
  });
  grid.addEventListener('pointerover', event => {
    const pixel = event.target.closest('.pixel');
    if (painting && pixel && pixel !== lastPainted) {
      lastPainted = pixel;
      paint(pixel);
    }
  });
  window.addEventListener('pointerup', () => { painting = false; lastPainted = null; });
  window.addEventListener('pointercancel', () => { painting = false; lastPainted = null; });

  document.querySelector('#zColorPalette').addEventListener('click', event => {
    const choice = event.target.closest('.color-choice');
    if (!choice) return;
    selectedColor = choice.dataset.color;
    document.querySelectorAll('.color-choice').forEach(button => button.classList.toggle('selected', button === choice));
  });
  valueInput.addEventListener('input', () => { output.value = valueInput.value; output.textContent = valueInput.value; });
  zToggle.addEventListener('change', () => {
    status.textContent = zToggle.checked
      ? 'O teste está ativo. Valores menores de Z ficam à frente.'
      : 'O teste está desativado. Cada nova pintura substitui a cor anterior.';
  });
  document.querySelector('#zClearButton').addEventListener('click', () => {
    pixels.forEach(({ element }, i) => {
      pixels[i].depth = Infinity;
      pixels[i].color = null;
      element.classList.remove('filled');
      element.style.removeProperty('--pixel-color');
      delete element.dataset.depth;
      element.querySelector('.pixel-z').textContent = '';
      element.setAttribute('aria-label', `Pixel ${i + 1}, vazio`);
    });
    status.textContent = zToggle.checked
      ? 'A tela foi limpa. Valores menores de Z ficam à frente.'
      : 'A tela foi limpa. O teste está desativado.';
    updateCount();
  });
})();

// Alterna entre as duas atividades e atualiza os textos de apoio.
document.querySelectorAll('.activity-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    const isZBuffer = tab.dataset.view === 'zbufferView';
    document.querySelectorAll('.activity-tab').forEach(item => item.classList.toggle('active', item === tab));
    document.querySelector('#cohenIntro').hidden = isZBuffer;
    document.querySelector('#cohenView').hidden = isZBuffer;
    document.querySelector('#zbufferView').hidden = !isZBuffer;
    document.querySelector('#footerLabel').textContent = isZBuffer ? 'VISIBILIDADE DE SUPERFÍCIES' : 'RECORTE DE PRIMITIVAS';
    document.querySelector('#footerHint').innerHTML = isZBuffer
      ? 'Pinte a grade para começar <span class="footer-arrow">↗</span>'
      : 'Arraste no canvas para começar <span class="footer-arrow">↗</span>';
  });
});
