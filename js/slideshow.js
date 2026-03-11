/**
 * Auto-Accounting - Hero Slideshow
 * Vanilla JavaScript image slideshow for the hero section
 */

document.addEventListener("DOMContentLoaded", function () {
  initHeroSlideshow();
});

/**
 * Initialize Hero Slideshow
 * Automatically cycles through background images
 */
function initHeroSlideshow() {
  const slides = document.querySelectorAll(".hero-slide");

  if (slides.length === 0) return;

  let currentSlide = 0;
  const totalSlides = slides.length;
  const slideInterval = 5000; // 5 seconds per slide

  // Function to show next slide
  function showNextSlide() {
    // Remove active class from current slide
    slides[currentSlide].classList.remove("active");

    // Move to next slide
    currentSlide = (currentSlide + 1) % totalSlides;

    // Add active class to new slide
    slides[currentSlide].classList.add("active");
  }

  // Function to show specific slide
  function showSlide(index) {
    if (index < 0 || index >= totalSlides) return;

    slides[currentSlide].classList.remove("active");
    currentSlide = index;
    slides[currentSlide].classList.add("active");
  }

  // Start the slideshow
  let autoSlide = setInterval(showNextSlide, slideInterval);

  // Pause on hover (optional - uncomment if needed)
  const heroSection = document.querySelector(".hero-section");

  if (heroSection) {
    // Pause slideshow when hovering
    heroSection.addEventListener("mouseenter", function () {
      clearInterval(autoSlide);
    });

    // Resume slideshow when not hovering
    heroSection.addEventListener("mouseleave", function () {
      autoSlide = setInterval(showNextSlide, slideInterval);
    });
  }

  // Optional: Add keyboard navigation
  document.addEventListener("keydown", function (e) {
    // Only if hero section is in view
    if (!heroSection || !isElementInView(heroSection)) return;

    if (e.key === "ArrowLeft") {
      clearInterval(autoSlide);
      const prevSlide = (currentSlide - 1 + totalSlides) % totalSlides;
      showSlide(prevSlide);
      autoSlide = setInterval(showNextSlide, slideInterval);
    } else if (e.key === "ArrowRight") {
      clearInterval(autoSlide);
      showNextSlide();
      autoSlide = setInterval(showNextSlide, slideInterval);
    }
  });

  // Preload images for smoother transitions
  preloadImages();
}

/**
 * Preload slideshow images
 */
function preloadImages() {
  const slides = document.querySelectorAll(".hero-slide");

  slides.forEach((slide) => {
    const bgImage = getComputedStyle(slide).backgroundImage;
    const urlMatch = bgImage.match(/url\(["']?(.+?)["']?\)/);

    if (urlMatch && urlMatch[1]) {
      const img = new Image();
      img.src = urlMatch[1];
    }
  });
}

/**
 * Check if element is in view
 */
function isElementInView(element) {
  const rect = element.getBoundingClientRect();
  return rect.bottom > 0 && rect.top < window.innerHeight;
}

/**
 * Optional: Add progress bar to slideshow
 * Uncomment and add corresponding CSS if needed
 */
/*
function addProgressBar() {
    const heroSection = document.querySelector('.hero-section');
    if (!heroSection) return;
    
    const progressBar = document.createElement('div');
    progressBar.className = 'slideshow-progress';
    progressBar.innerHTML = '<div class="slideshow-progress-bar"></div>';
    heroSection.appendChild(progressBar);
    
    // Add CSS styles
    const style = document.createElement('style');
    style.textContent = `
        .slideshow-progress {
            position: absolute;
            bottom: 0;
            left: 0;
            width: 100%;
            height: 4px;
            background: rgba(255, 255, 255, 0.3);
            z-index: 10;
        }
        .slideshow-progress-bar {
            height: 100%;
            background: var(--accent-gold);
            animation: progress 5s linear infinite;
        }
        @keyframes progress {
            from { width: 0%; }
            to { width: 100%; }
        }
    `;
    document.head.appendChild(style);
}
*/
