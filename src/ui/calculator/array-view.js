import '../../styles/calculator/array-view.css';
import { angle, clamp, arrayGeometry } from './array-geometry.js';
import { renderArray } from './array-renderer.js';

const translations = {
  ru: {
    title: 'Станция в 3D',
    preview: 'Сколько панелей поместится',
    regional: 'Панели в 3D',
    note: 'Условная форма крыши. Раскладку уточнит инженер.',
    estimate: 'Показан предварительный максимум. Форма крыши условная.',
    sample: 'Показаны только панели. Параметры крыши задаются в режиме Pro.',
    grouped: 'Панели объединены в группы.',
    drag: 'Потяните для поворота или используйте клавиши со стрелками.',
    left: 'Повернуть влево',
    right: 'Повернуть вправо',
    top: 'Вид сверху',
    reset: 'Исходный вид',
    full: 'Увеличить модель',
    close: 'Закрыть',
    zoom: 'Масштаб',
    tilt: 'Наклон',
    bearing: 'Азимут',
    automatic: 'Углы уточняются при расчёте.'
  },
  hy: {
    title: 'Կայանը 3D տեսքով',
    preview: 'Քանի վահանակ կտեղավորվի',
    regional: 'Վահանակները 3D տեսքով',
    note: 'Տանիքի ձևը պայմանական է։ Դասավորությունը կճշտի ինժեները։',
    estimate: 'Ցուցադրված է նախնական առավելագույն քանակը։ Տանիքի ձևը պայմանական է։',
    sample: 'Ցուցադրված են միայն վահանակները։ Տանիքը նշեք մասնագիտական ռեժիմում։',
    grouped: 'Վահանակները ցուցադրված են խմբերով։',
    drag: 'Պտտելու համար քաշեք կամ օգտագործեք սլաքները։',
    left: 'Պտտել ձախ',
    right: 'Պտտել աջ',
    top: 'Տեսք վերևից',
    reset: 'Սկզբնական տեսք',
    full: 'Մեծացնել մոդելը',
    close: 'Փակել',
    zoom: 'Մասշտաբ',
    tilt: 'Թեքություն',
    bearing: 'Ազիմուտ',
    automatic: 'Անկյունները ճշտվում են հաշվարկի ժամանակ։'
  },
  en: {
    title: 'Your system in 3D',
    preview: 'How many panels will fit?',
    regional: 'Panels in 3D',
    note: 'Illustrative roof shape. An engineer will confirm placement.',
    estimate: 'Estimated maximum panel count on a schematic roof.',
    sample: 'Panels only. Enter your roof details in Professional mode.',
    grouped: 'Panels are shown in groups.',
    drag: 'Drag to rotate or use the arrow keys.',
    left: 'Rotate left',
    right: 'Rotate right',
    top: 'Top view',
    reset: 'Reset view',
    full: 'Expand model',
    close: 'Close',
    zoom: 'Zoom',
    tilt: 'Tilt',
    bearing: 'Azimuth',
    automatic: 'Angles will be confirmed during calculation.'
  }
};
const paths = {
  cube: 'M12 2 21 7v10l-9 5-9-5V7Zm0 20V12L3 7m9 5 9-5M7.5 4.5l9 5',
  left: 'M9 5 4 10l5 5M4 10h10a6 6 0 0 1 6 6v3',
  right: 'm15 5 5 5-5 5m5-5H10a6 6 0 0 0-6 6v3',
  top: 'm12 3 10 6-10 6L2 9ZM3 14l9 6 9-6',
  reset: 'M3 5v6h6M3 11a9 9 0 1 1 2.7 7',
  full: 'M9 4H4v5m11-5h5v5M9 20H4v-5m11 5h5v-5',
  close: 'M6 6l12 12M6 18 18 6'
};
const icon = (key) => {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', paths[key]);
  svg.append(path);
  return svg;
};
const part = (tag, name) => {
  const node = document.createElement(tag);
  node.className = 'solar-view__' + name;
  return node;
};

class SolarArrayView extends HTMLElement {
  connectedCallback() {
    if (this.model && this.canvas) this.refresh();
  }
  disconnectedCallback() {
    this.observer?.disconnect();
    cancelAnimationFrame(this.frame);
    this.frame = null;
    if (this.dialog?.open) this.dialog.close();
  }
  refresh() {
    const model = arrayGeometry(this.options);
    this.hidden = !model;
    if (!model) return;
    this.model = model;
    const { locale, preview, regional, automatic } = this.options;
    this.copy = translations[locale?.split('-')[0]] ?? translations.en;
    if (!this.canvas) this.build();
    if (!this.ctx) {
      this.hidden = true;
      return;
    }
    const t = this.copy;
    const format = (value) =>
      new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(value);
    this.headingLabel.textContent = regional ? t.regional : preview ? t.preview : t.title;
    this.numbers.textContent = format(model.count) + ' × ' + format(model.watts) + ' W';
    this.note.textContent = [
      regional ? t.sample : preview ? t.estimate : t.note,
      automatic ? t.automatic : '',
      model.grouped ? t.grouped : ''
    ]
      .filter(Boolean)
      .join(' ');
    this.angles.textContent = regional
      ? ''
      : t.tilt +
        ' ' +
        format(model.tilt) +
        '°' +
        (model.azimuth === null ? '' : '  ·  ' + t.bearing + ' ' + format(model.azimuth) + '°');
    this.canvas.setAttribute(
      'aria-label',
      [
        this.headingLabel.textContent,
        this.numbers.textContent,
        this.angles.textContent,
        t.drag
      ].join('. ')
    );
    this.dialog.setAttribute('aria-label', this.headingLabel.textContent);
    this.observer?.observe(this.canvas);
    this.schedule();
  }
  build() {
    const t = this.copy;
    const sheet = part('div', 'sheet');
    const bar = part('div', 'bar');
    this.headingLabel = part('strong', 'title');
    this.canvas = part('canvas', 'scene');
    this.canvas.tabIndex = 0;
    this.canvas.setAttribute('role', 'img');
    this.canvas.title = t.drag;
    this.ctx = this.canvas.getContext('2d');
    if (!this.ctx) return;
    const buttons = part('div', 'buttons');
    const button = (key, fn) => {
      const control = part('button', key);
      control.type = 'button';
      control.title = t[key];
      control.setAttribute('aria-label', t[key]);
      control.append(icon(key));
      control.addEventListener('click', fn);
      return control;
    };
    this.view = { heading: 31, elevation: 33, zoom: 1 };
    const adjust = (heading, elevation) => {
      this.view.heading = angle(heading);
      this.view.elevation = clamp(elevation, 9, 90);
      this.schedule();
    };
    const rotate = (delta) => adjust(this.view.heading + delta, this.view.elevation);
    const zoom = part('input', 'zoom');
    zoom.type = 'range';
    zoom.min = '.65';
    zoom.max = '2';
    zoom.step = '.05';
    zoom.value = '1';
    zoom.setAttribute('aria-label', t.zoom);
    zoom.addEventListener('input', () => {
      this.view.zoom = Number(zoom.value);
      this.schedule();
    });
    const scale = part('div', 'scale');
    const sign = (text) => {
      const node = part('span', 'sign');
      node.setAttribute('aria-hidden', 'true');
      node.textContent = text;
      return node;
    };
    scale.append(sign('−'), zoom, sign('+'));
    const home = () => {
      zoom.value = '1';
      this.view.zoom = 1;
      adjust(31, 33);
    };
    const top = () => adjust((this.model.azimuth ?? 180) - 180, 90);
    buttons.append(
      button('left', () => rotate(-30)),
      button('top', top),
      button('right', () => rotate(30)),
      button('reset', home),
      scale
    );
    this.dialog = part('dialog', 'dialog');
    const expand = button('full', () => {
      if (this.dialog.open) return;
      this.style.minHeight = this.clientHeight + 'px';
      this.dialog.append(sheet);
      this.dialog.showModal();
      close.focus({ preventScroll: true });
      this.schedule();
    });
    const close = button('close', () => this.dialog.close());
    this.dialog.addEventListener('click', (event) => {
      if (event.target === this.dialog) this.dialog.close();
    });
    this.dialog.addEventListener('close', () => {
      this.prepend(sheet);
      this.style.minHeight = '';
      this.view.zoom = 1;
      zoom.value = '1';
      if (this.isConnected) expand.focus({ preventScroll: true });
      this.schedule();
    });
    this.numbers = part('span', 'numbers');
    this.note = part('span', 'note');
    this.angles = part('span', 'angles');
    bar.append(icon('cube'), this.headingLabel, expand, close);
    const caption = part('div', 'caption');
    caption.append(this.numbers, this.angles);
    sheet.append(bar, this.canvas, buttons, caption, this.note);
    this.append(sheet, this.dialog);
    this.canvas.addEventListener('keydown', (event) => {
      const actions = {
        ArrowLeft: () => rotate(-10),
        ArrowRight: () => rotate(10),
        ArrowUp: () => adjust(this.view.heading, this.view.elevation + 8),
        ArrowDown: () => adjust(this.view.heading, this.view.elevation - 8),
        Home: home,
        End: top
      };
      if (!Object.hasOwn(actions, event.key)) return;
      event.preventDefault();
      actions[event.key]();
    });
    let drag;
    this.canvas.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || !event.isPrimary) return;
      this.canvas.setPointerCapture(event.pointerId);
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, ...this.view };
    });
    this.canvas.addEventListener('pointermove', (event) => {
      if (!drag || drag.id !== event.pointerId) return;
      adjust(
        drag.heading + (event.clientX - drag.x) * 0.5,
        drag.elevation + (event.clientY - drag.y) * 0.4
      );
    });
    this.canvas.addEventListener('lostpointercapture', () => {
      drag = null;
    });
    this.observer = new ResizeObserver(() => this.schedule());
  }
  schedule() {
    if (this.frame || !this.isConnected || this.hidden) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = null;
      const width = this.canvas.clientWidth,
        height = this.canvas.clientHeight;
      if (!width || !height || !this.ctx) return;
      const ratio = Math.min(2.5, window.devicePixelRatio || 1);
      const w = Math.round(width * ratio),
        h = Math.round(height * ratio);
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
      this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      renderArray(this.ctx, this.model, this.view, width, height);
    });
  }
}
customElements.define('solar-array-view', SolarArrayView);
