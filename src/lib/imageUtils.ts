export const getImageUrl = (imagePath: string | null | undefined): string => {
  if (!imagePath) return '/images/placeholder.jpg';
  
  // If it's already a full URL, return as is
  if (imagePath.startsWith('http')) return imagePath;
  
  // Ensure path starts with /
  const path = imagePath.startsWith('/') ? imagePath : '/' + imagePath;
  
  // In production, serve directly from the domain (web server should handle this)
  // In development, use the backend server
  if (import.meta.env.PROD) {
    return `https://elissh.com${path}`;
  } else {
    return `http://localhost:5000${path}`;
  }
};