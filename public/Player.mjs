class Player {
  constructor({ x, y, score, id }) {
    this.x = x;
    this.y = y;
    this.score = score || 0;
    this.id = id;
    this.width = 30;
    this.height = 30;
  }

  movePlayer(dir, speed) {
    if (dir === 'up')    this.y -= speed;
    if (dir === 'down')  this.y += speed;
    if (dir === 'left')  this.x -= speed;
    if (dir === 'right') this.x += speed;
  }

  collision(item) {
    return (
      this.x < item.x + item.width &&
      this.x + this.width > item.x &&
      this.y < item.y + item.height &&
      this.y + this.height > item.y
    );
  }

  calculateRank(arr) {
    const sorted = arr.slice().sort((a, b) => b.score - a.score);
    const rank = sorted.findIndex(p => p.id === this.id) + 1;
    return `Rank: ${rank}/${arr.length}`;
  }
}

try {
  module.exports = Player;
} catch(e) {}

export default Player;