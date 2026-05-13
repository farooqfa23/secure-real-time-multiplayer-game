class Collectible {
  constructor({ x, y, value, id }) {
    this.x = x;
    this.y = y;
    this.value = value || 1;
    this.id = id;
    this.width = 20;
    this.height = 20;
  }
}

try {
  module.exports = Collectible;
} catch(e) {}

export default Collectible;