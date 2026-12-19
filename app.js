const topology = document.querySelector('.topology');
const board = topology.querySelector('canvas');
const pen = board.getContext('2d');

if (pen) {
  mountTopology();
}

function mountTopology() {
  const buttons = [...topology.querySelectorAll('[data-cards]')];
  const note = topology.querySelector('.topology-note');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const notes = {
    2: '2 卡昇腾环境完成 32 项测试',
    4: '已编写 4 卡组合测试用例',
    8: '已编写 8 卡组合测试用例',
  };

  let size = { width: 0, height: 0 };
  let count = 2;
  let frame = 0;
  let animationStart = 0;

  function draw(seconds) {
    const { width, height } = size;
    if (!width || !height) return;
    const rows = count === 2 ? 1 : 2;
    const columns = count / rows;
    const gapX = Math.min(count === 8 ? 92 : 142, width / (columns + .65));
    const gapY = Math.min(91, height / 2);
    const firstX = (width - gapX * (columns - 1)) / 2;
    const firstY = (height - gapY * (rows - 1)) / 2;
    const nodes = Array.from({ length: count }, (_, index) => ({
      x: firstX + (index % columns) * gapX,
      y: firstY + Math.floor(index / columns) * gapY,
    }));

    pen.clearRect(0, 0, width, height);
    nodes.forEach((node, index) => {
      if (index % columns < columns - 1) drawTrace(node, nodes[index + 1], seconds, index);
      if (index + columns < count) drawTrace(node, nodes[index + columns], seconds, index + 2);
    });
    const chipSize = Math.min(55, gapX - 15, height * .36);
    nodes.forEach((node, index) => drawChip(node, index, chipSize));
  }

  function tick(now) {
    const elapsed = (now - animationStart) / 1000;
    if (elapsed >= 4.4) {
      draw();
      frame = 0;
      return;
    }
    draw(elapsed);
    frame = requestAnimationFrame(tick);
  }

  function play() {
    cancelAnimationFrame(frame);
    frame = 0;
    draw();
    if (!reducedMotion.matches) {
      animationStart = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  topology.hidden = false;
  const resize = new ResizeObserver(() => {
    const { width, height } = board.getBoundingClientRect();
    const scale = Math.min(devicePixelRatio || 1, 2);
    size = { width, height };
    board.width = Math.round(width * scale);
    board.height = Math.round(height * scale);
    pen.setTransform(scale, 0, 0, scale, 0, 0);
    draw();
  });

  resize.observe(board);
  reducedMotion.addEventListener('change', play);
  buttons.forEach(button => {
    button.addEventListener('click', () => {
      count = Number(button.dataset.cards);
      buttons.forEach(option => option.setAttribute('aria-pressed', String(option === button)));
      if (note.textContent !== notes[count]) note.textContent = notes[count];
      play();
    });
  });
  play();
}

function drawTrace(from, to, seconds, offset) {
  const horizontal = from.y === to.y;
  const xOffset = horizontal ? 0 : 3.5;
  const yOffset = horizontal ? 3.5 : 0;
  pen.lineWidth = 1;
  pen.strokeStyle = '#548675';
  pen.beginPath();
  pen.moveTo(from.x - xOffset, from.y - yOffset);
  pen.lineTo(to.x - xOffset, to.y - yOffset);
  pen.moveTo(from.x + xOffset, from.y + yOffset);
  pen.lineTo(to.x + xOffset, to.y + yOffset);
  pen.stroke();

  const progress = seconds === undefined ? .5 : (seconds * .74 + offset * .19 + .18) % 1;
  const x = from.x + (to.x - from.x) * progress + xOffset;
  const y = from.y + (to.y - from.y) * progress + yOffset;
  pen.save();
  pen.fillStyle = seconds === undefined ? '#88bba2' : '#e4ffc2';
  if (seconds !== undefined) {
    pen.shadowBlur = 13;
    pen.shadowColor = '#bded9f';
  }
  pen.beginPath();
  pen.arc(x, y, seconds === undefined ? 1.6 : 2.45, 0, Math.PI * 2);
  pen.fill();
  pen.restore();
}

function drawChip({ x, y }, index, size) {
  const half = size / 2;
  pen.lineWidth = 1;
  pen.beginPath();
  pen.roundRect(x - half, y - half, size, size, 7);
  pen.fillStyle = '#19392e';
  pen.fill();
  pen.strokeStyle = '#83ab93';
  pen.stroke();

  pen.beginPath();
  pen.roundRect(x - half + 5, y - half + 5, size - 10, size - 10, 4);
  pen.strokeStyle = '#527b69';
  pen.stroke();

  pen.fillStyle = '#cdebd3';
  pen.font = '600 11px Consolas, monospace';
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillText(String(index + 1).padStart(2, '0'), x, y);
}
