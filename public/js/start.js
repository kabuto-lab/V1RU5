// Language switching functionality is now handled by language.js
document.addEventListener('DOMContentLoaded', () => {
  const startButton = document.getElementById('start-button');

  // Set up start button
  startButton.addEventListener('click', () => {
    // Navigate to lab screen
    window.location.href = 'lab.html';
  });
});