'use strict';
// Theme list shared by the overlay and the dashboard picker (colours live in stream-todo-themes.css).
window.StreamTodoThemes = [
    { id: 'custom', name: 'Custom colours', done: '✅', left: '', right: '' },
    { id: 'candy-cane', name: 'Candy Cane Christmas', done: '🎄', left: '🎄', right: '❄️' },
    { id: 'winterlights', name: 'Winterlights Glow', done: '✨', left: '✨', right: '🕯️' },
    { id: 'cabin', name: 'Cozy Cabin', done: '☕', left: '☕', right: '🧦' },
    { id: 'gingerbread', name: 'Gingerbread', done: '🍪', left: '🍪', right: '🍬' },
    { id: 'frosted', name: 'Frosted Snowfall', done: '❄️', left: '❄️', right: '⛄' },
    { id: 'neon', name: 'Neon Holiday', done: '🎁', left: '🎁', right: '💜' },
    { id: 'mistletoe', name: 'Mistletoe & Gold', done: '🌿', left: '🌿', right: '🔔' },
    { id: 'valentine', name: 'Valentine / Spring', done: '💖', left: '💖', right: '🌸' },
    { id: 'halloween', name: 'Halloween Spooky', done: '🎃', left: '🎃', right: '👻' }
];
window.StreamTodoThemes.find = function (id) {
    for (var i = 0; i < this.length; i++) if (this[i].id === id) return this[i];
    return this[0];
};
