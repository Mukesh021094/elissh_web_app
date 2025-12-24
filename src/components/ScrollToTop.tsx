import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const ScrollToTop = () => {
  const { pathname, search } = useLocation();

  useEffect(() => {
    // Multiple approaches to ensure scroll to top works
    const scrollToTop = () => {
      // Method 1: Standard scroll
      window.scrollTo(0, 0);
      
      // Method 2: Document element scroll
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
      
      // Method 3: For any scrollable containers
      const scrollableElements = document.querySelectorAll('[data-scroll-container]');
      scrollableElements.forEach(el => {
        el.scrollTop = 0;
      });
    };

    // Execute immediately
    scrollToTop();
    
    // Execute after a short delay to handle async rendering
    setTimeout(scrollToTop, 10);
    
    // Execute after longer delay for heavy components
    setTimeout(scrollToTop, 100);
  }, [pathname, search]);

  return null;
};

export default ScrollToTop;