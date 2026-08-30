document.addEventListener('DOMContentLoaded', () => {
    const fadeElements = document.querySelectorAll('h1, .card, .spline-wrapper, .about-section');
    
    fadeElements.forEach((element, index) => {
        setTimeout(() => {
            element.style.opacity = '1';
            element.style.transform = 'translateY(0)';
        }, 100 + (index * 200));
    });
});


const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
};

const observerCallback = (entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('visible');
        }
    });
};

const observer = new IntersectionObserver(observerCallback, observerOptions);


document.addEventListener('DOMContentLoaded', () => {
    const scrollElements = document.querySelectorAll('.about-section');
    scrollElements.forEach(el => {
        el.classList.add('scroll-fade');
        observer.observe(el);
    });
});