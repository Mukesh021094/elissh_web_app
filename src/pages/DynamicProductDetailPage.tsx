import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ProductCard } from "@/components/ProductCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Heart, Share2, Star, Plus, Minus, ShoppingBag, Truck, RotateCcw, Shield, CheckCircle } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { cartAPI, wishlistAPI, productsAPI } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import SEOHead from "@/components/SEOHead";
import Breadcrumbs from "@/components/Breadcrumbs";
import ReviewsSection from "@/components/ReviewsSection";
import UserGallerySection from "@/components/UserGallerySection";
import MobileProductTabs from "@/components/MobileProductTabs";

const DynamicProductDetailPage = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [recentlyViewed, setRecentlyViewed] = useState([]);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState(0);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [addingToCart, setAddingToCart] = useState(false);

  useEffect(() => {
    if (id) {
      fetchProduct();
      fetchRelatedProducts();
      checkWishlistStatus();
      loadRecentlyViewed();
    }
  }, [id]);

  useEffect(() => {
    if (product) {
      addToRecentlyViewed(product);
    }
  }, [product]);

  // Update main image when variant changes
  useEffect(() => {
    if (product?.variants && product.variants[selectedVariant]?.image) {
      // Find the variant image in the product images array or set it as main image
      const variantImage = product.variants[selectedVariant].image;
      const variantImageIndex = product.images?.findIndex(img => img === variantImage);
      
      if (variantImageIndex !== -1) {
        setSelectedImage(variantImageIndex);
      } else if (variantImage) {
        // If variant image is not in the main images array, we'll handle it in the image display
        setSelectedImage(-1); // Special index for variant image
      }
    }
  }, [selectedVariant, product]);

  const checkWishlistStatus = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/wishlist`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      const data = await response.json();
      if (data.success && data.wishlist.items) {
        const isInWishlist = data.wishlist.items.some(item => item.productId === parseInt(id!));
        setIsWishlisted(isInWishlist);
      }
    } catch (error) {
      console.error('Failed to check wishlist status:', error);
    }
  };

  const fetchProduct = async () => {
    try {
      setLoading(true);
      const response = await productsAPI.getById(id!);
      setProduct(response.product);
    } catch (error) {
      toast({ title: 'Failed to load product', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const fetchRelatedProducts = async () => {
    try {
      const response = await productsAPI.getProducts({ limit: 4 });
      setRelatedProducts(response.products || []);
    } catch (error) {
      console.error('Failed to fetch related products');
    }
  };

  const handleAddToCart = async () => {
    setAddingToCart(true);
    try {
      const token = localStorage.getItem('token');
      
      if (!token) {
        // Guest user - handle with localStorage
        const guestCart = JSON.parse(localStorage.getItem('guestCart') || '[]');
        const existingItemIndex = guestCart.findIndex(item => item.id === parseInt(id!));
        
        if (existingItemIndex > -1) {
          guestCart[existingItemIndex].quantity += quantity;
        } else {
          guestCart.push({
            id: parseInt(id!),
            name: product.name,
            brand: product.brand,
            price: parseFloat(product.price),
            image: product.images?.[0] ? `${import.meta.env.VITE_API_URL?.replace('/api', '') || 'https://elissh.com'}${product.images[0]}` : '/images/placeholder.jpg',
            quantity: quantity
          });
        }
        
        localStorage.setItem('guestCart', JSON.stringify(guestCart));
        window.dispatchEvent(new CustomEvent('cartUpdated'));
        
        toast({ title: "Added to cart successfully!" });
        return;
      }
      
      // Logged in user - use API
      await cartAPI.add({
        productId: parseInt(id!),
        quantity,
        variant: product?.variants?.length > 0 ? { name: product.variants[selectedVariant]?.type, value: product.variants[selectedVariant]?.name } : null
      });
      toast({ title: "Added to cart successfully!" });
      // Trigger header refresh
      window.dispatchEvent(new CustomEvent('cartUpdated'));
    } catch (error) {
      toast({ title: "Failed to add to cart", variant: "destructive" });
    }
    setAddingToCart(false);
  };

  const handleWishlist = async () => {
    if (!user) {
      toast({ title: "Please login to add to wishlist", variant: "destructive" });
      return;
    }
    try {
      console.log('Wishlist action:', { isWishlisted, productId: id });
      
      if (isWishlisted) {
        const result = await wishlistAPI.remove(parseInt(id!));
        console.log('Remove result:', result);
        setIsWishlisted(false);
        toast({ title: "Removed from wishlist" });
      } else {
        const result = await wishlistAPI.add(parseInt(id!));
        console.log('Add result:', result);
        setIsWishlisted(true);
        toast({ title: "Added to wishlist!" });
      }
      // Trigger header refresh
      window.dispatchEvent(new CustomEvent('wishlistUpdated'));
    } catch (error) {
      console.error('Wishlist error:', error);
      toast({ title: "Failed to update wishlist", variant: "destructive" });
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast({ title: "Link copied to clipboard!" });
    } catch (error) {
      toast({ title: "Failed to copy link", variant: "destructive" });
    }
  };

  const addProductToCart = async (productToAdd, quantity = 1) => {
    try {
      const token = localStorage.getItem('token');
      
      if (!token) {
        // Guest user - handle with localStorage
        const guestCart = JSON.parse(localStorage.getItem('guestCart') || '[]');
        const existingItemIndex = guestCart.findIndex(item => item.id === productToAdd.id);
        
        if (existingItemIndex > -1) {
          guestCart[existingItemIndex].quantity += quantity;
        } else {
          guestCart.push({
            id: productToAdd.id,
            name: productToAdd.name,
            brand: productToAdd.brand,
            price: parseFloat(productToAdd.price),
            image: productToAdd.images?.[0] ? `${import.meta.env.VITE_API_URL?.replace('/api', '') || 'https://elissh.com'}${productToAdd.images[0]}` : '/images/placeholder.jpg',
            quantity: quantity
          });
        }
        
        localStorage.setItem('guestCart', JSON.stringify(guestCart));
        window.dispatchEvent(new CustomEvent('cartUpdated'));
        return;
      }
      
      // Logged in user - use API
      await cartAPI.add({
        productId: productToAdd.id,
        quantity
      });
      window.dispatchEvent(new CustomEvent('cartUpdated'));
    } catch (error) {
      throw error;
    }
  };

  const handleBundleAddToCart = async () => {
    try {
      setAddingToCart(true);
      
      // Add current product
      await addProductToCart(product, 1);
      
      // Add bundle products
      for (const bundleProduct of relatedProducts.slice(0, 2)) {
        await addProductToCart(bundleProduct, 1);
      }
      
      toast({ title: "Bundle added to cart successfully!" });
    } catch (error) {
      toast({ title: "Failed to add bundle to cart", variant: "destructive" });
    } finally {
      setAddingToCart(false);
    }
  };

  const handleUpgradeNow = async (upgradeProduct) => {
    try {
      await addProductToCart(upgradeProduct, 1);
      toast({ title: `${upgradeProduct.name} added to cart!` });
    } catch (error) {
      toast({ title: "Failed to add product to cart", variant: "destructive" });
    }
  };

  const handleAddToRoutine = async (routineProduct) => {
    try {
      await addProductToCart(routineProduct, 1);
      toast({ title: `${routineProduct.name} added to routine!` });
    } catch (error) {
      toast({ title: "Failed to add to routine", variant: "destructive" });
    }
  };

  const handleCompleteRoutine = async () => {
    try {
      setAddingToCart(true);
      
      // Add all routine products
      for (const routineProduct of relatedProducts.slice(2, 5)) {
        await addProductToCart(routineProduct, 1);
      }
      
      toast({ title: "Complete routine added to cart!" });
    } catch (error) {
      toast({ title: "Failed to add routine to cart", variant: "destructive" });
    } finally {
      setAddingToCart(false);
    }
  };

  const loadRecentlyViewed = () => {
    const recent = JSON.parse(localStorage.getItem('recentlyViewed') || '[]');
    setRecentlyViewed(recent);
  };

  const addToRecentlyViewed = (product) => {
    const recent = JSON.parse(localStorage.getItem('recentlyViewed') || '[]');
    const filtered = recent.filter(item => item.id !== product.id);
    const updated = [product, ...filtered].slice(0, 6); // Keep only 6 recent items
    localStorage.setItem('recentlyViewed', JSON.stringify(updated));
    setRecentlyViewed(updated);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-12">
          <div className="flex justify-center items-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-12">
          <div className="text-center py-20">
            <h1 className="text-2xl font-bold mb-4">Product Not Found</h1>
            <Button onClick={() => window.location.href = '/'}>Go Home</Button>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  const discountPercentage = product.originalPrice && product.originalPrice > product.price 
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  // Generate SEO data
  const seoTitle = product.metaTitle || `${product.name} - ${product.brand} | Elissh Beauty`;
  const seoDescription = product.metaDescription || `Shop ${product.name} by ${product.brand}. ${product.shortDescription || product.description.substring(0, 120)}. Free shipping in UAE.`;
  const seoKeywords = product.seoKeywords || [product.name.toLowerCase(), product.brand.toLowerCase(), 'cosmetics uae', 'beauty products'];
  const canonicalUrl = `https://elissh.com/product/${product.slug || product.id}`;
  
  // Generate structured data
  const structuredData = {
    "@context": "https://schema.org/",
    "@type": "Product",
    "name": product.name,
    "brand": {
      "@type": "Brand",
      "name": product.brand
    },
    "description": product.description,
    "sku": product.sku,
    "image": product.images?.map(img => `${import.meta.env.VITE_API_URL?.replace('/api', '') || 'https://elissh.com'}${img}`) || [],
    "offers": {
      "@type": "Offer",
      "price": product.price,
      "priceCurrency": "AED",
      "availability": product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      "seller": {
        "@type": "Organization",
        "name": "Elissh Beauty"
      }
    },
    "aggregateRating": product.rating?.count > 0 ? {
      "@type": "AggregateRating",
      "ratingValue": product.rating.average,
      "reviewCount": product.rating.count
    } : undefined
  };

  const breadcrumbItems = [
    { label: product.category?.name || 'Products', href: `/category/${product.category?.slug || 'products'}` },
    { label: product.name.length > 30 ? `${product.name.substring(0, 30)}...` : product.name }
  ];

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title={seoTitle}
        description={seoDescription}
        keywords={seoKeywords}
        canonicalUrl={canonicalUrl}
        ogImage={product.images?.[0] ? `${import.meta.env.VITE_API_URL?.replace('/api', '') || 'https://elissh.com'}${product.images[0]}` : undefined}
        ogType="product"
        structuredData={structuredData}
      />
      <Header />
      
      <div className="container mx-auto px-4 py-4 lg:py-12">
        {/* Breadcrumb - Hidden on Mobile */}
        <Breadcrumbs items={breadcrumbItems} className="mb-8 hidden lg:block" />

        {/* Product Section */}
        <div className="grid lg:grid-cols-2 lg:gap-12 mb-16">
          {/* Mobile Product Name - Above Image */}
          <div className="lg:hidden mb-6">
            <div className="flex items-center gap-3 mb-2">
              <p className="text-lg text-muted-foreground">{product.brand}</p>
              
              <div className="flex items-center gap-2">
                {product.isFeatured && (
                  <Badge variant="secondary" className="bg-primary/10 text-primary hover:bg-primary/20 text-xs">
                    Bestseller
                  </Badge>
                )}
                {product.isHalal && (
                  <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 text-xs">
                    ✓ Halal
                  </Badge>
                )}
                {product.isVegan && (
                  <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 text-xs">
                    🌱 Vegan
                  </Badge>
                )}
                {product.isCrueltyFree && (
                  <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200 text-xs">
                    🐰 Cruelty Free
                  </Badge>
                )}
              </div>
            </div>
            
            <h1 className="text-2xl font-bold text-foreground">
              {product.name}
            </h1>
          </div>

          {/* Images */}
          <div>
            <div className="relative rounded-2xl overflow-hidden shadow-elevated mb-4 aspect-square bg-gray-100 flex items-center justify-center">
              {(() => {
                // Determine which media to show
                let mediaToShow = null;
                let mediaType = 'image';
                
                // Check if selected index corresponds to a video
                const videoStartIndex = product.images?.length || 0;
                if (selectedImage >= videoStartIndex && product.videos && product.videos.length > 0) {
                  const videoIndex = selectedImage - videoStartIndex;
                  if (videoIndex < product.videos.length) {
                    mediaToShow = product.videos[videoIndex];
                    mediaType = 'video';
                  }
                }
                
                // If selectedImage is -1, show variant image
                if (!mediaToShow && selectedImage === -1 && product?.variants?.[selectedVariant]?.image) {
                  mediaToShow = product.variants[selectedVariant].image;
                  mediaType = 'image';
                } else if (!mediaToShow && product.images && Array.isArray(product.images) && product.images.length > 0 && selectedImage >= 0) {
                  mediaToShow = product.images[selectedImage];
                  mediaType = 'image';
                } else if (!mediaToShow && product.images && Array.isArray(product.images) && product.images.length > 0) {
                  mediaToShow = product.images[0];
                  mediaType = 'image';
                }
                
                if (mediaToShow) {
                  const fullMediaUrl = mediaToShow.startsWith('http') 
                    ? mediaToShow 
                    : `https://elissh.com${mediaToShow.startsWith('/') ? mediaToShow : '/' + mediaToShow}`;
                  
                  if (mediaType === 'video') {
                    return (
                      <video
                        src={fullMediaUrl}
                        className="w-full h-full object-cover"
                        controls
                        muted
                        preload="metadata"
                        playsInline
                        style={{ aspectRatio: '1/1' }}
                        onError={(e) => {
                          console.error('Product video load error:', e.target.src);
                          e.target.style.display = 'none';
                        }}
                      />
                    );
                  } else {
                    return (
                      <img
                        src={fullMediaUrl}
                        alt={product.name}
                        className="w-full h-full object-cover"
                        onLoad={() => console.log('Product image loaded:', mediaToShow)}
                        onError={(e) => {
                          console.error('Product image load error:', e.target.src);
                          const target = e.target as HTMLImageElement;
                          
                          // Try fallback URL if original fails
                          if (!target.src.includes('/api/')) {
                            const fallbackUrl = target.src.replace('https://elissh.com', 'https://elissh.com/api');
                            console.log('Trying fallback URL:', fallbackUrl);
                            target.src = fallbackUrl;
                            return;
                          }
                          
                          // If fallback also fails, hide image
                          target.style.display = 'none';
                        }}
                      />
                    );
                  }
                } else {
                  return (
                    <div className="text-gray-400 text-center flex-col items-center justify-center">
                      <ShoppingBag className="h-20 w-20 mx-auto mb-4" />
                      <p>No media available</p>
                    </div>
                  );
                }
              })()}
            </div>
            {/* Image Gallery */}
            {(() => {
              const allMedia = [];
              
              // Add main product images
              if (product.images && product.images.length > 0) {
                allMedia.push(...product.images.map((img, index) => ({ src: img, index, type: 'image' })));
              }
              
              // Add product videos
              if (product.videos && product.videos.length > 0) {
                allMedia.push(...product.videos.map((video, index) => ({ src: video, index: product.images?.length + index || index, type: 'video' })));
              }
              
              // Add variant images that aren't already in main images
              if (product.variants) {
                product.variants.forEach((variant, variantIndex) => {
                  if (variant.image && !product.images?.includes(variant.image)) {
                    allMedia.push({ src: variant.image, index: -1 - variantIndex, type: 'variant', variantIndex });
                  }
                });
              }
              
              if (allMedia.length > 1) {
                return (
                  <div className="grid grid-cols-4 gap-4 mb-6">
                    {allMedia.map((mediaData, i) => {
                      const isSelected = selectedImage === mediaData.index;
                      
                      return (
                        <button
                          key={`${mediaData.type}-${i}`}
                          onClick={() => {
                            setSelectedImage(mediaData.index);
                            // If clicking on a variant image, also select that variant
                            if (mediaData.type === 'variant' && mediaData.variantIndex !== undefined) {
                              setSelectedVariant(mediaData.variantIndex);
                            }
                          }}
                          className={`rounded-lg overflow-hidden border-2 transition-all relative ${
                            isSelected ? "border-primary" : "border-transparent"
                          }`}
                        >
                          {mediaData.type === 'video' ? (
                            <>
                              <video 
                                src={mediaData.src.startsWith('http') ? mediaData.src : `https://elissh.com${mediaData.src.startsWith('/') ? mediaData.src : '/' + mediaData.src}`}
                                className="w-full aspect-square object-cover"
                                muted
                                preload="metadata"
                                onError={(e) => {
                                  e.target.style.display = 'none';
                                }}
                              />
                              <div className="absolute inset-0 flex items-center justify-center bg-black/30 hover:bg-black/40 transition-colors">
                                <div className="w-8 h-8 bg-white/90 rounded-full flex items-center justify-center shadow-lg">
                                  <div className="w-0 h-0 border-l-[8px] border-l-black border-y-[6px] border-y-transparent ml-1"></div>
                                </div>
                              </div>
                            </>
                          ) : (
                            <img 
                              src={mediaData.src.startsWith('http') ? mediaData.src : `https://elissh.com${mediaData.src.startsWith('/') ? mediaData.src : '/' + mediaData.src}`} 
                              alt={`View ${i + 1}`} 
                              className="w-full aspect-square object-cover"
                              onError={(e) => {
                                e.target.style.display = 'none';
                              }}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                );
              }
              return null;
            })()}
          </div>

          {/* Details */}
          <div>
            {/* Mobile Rating and Price - Below Image */}
            <div className="lg:hidden mb-6">
              <div className="flex items-center gap-4 mb-4">
                <div className="flex items-center gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className={`h-4 w-4 ${i < Math.floor(product.avgRating || product.rating?.average || 0) ? 'fill-primary text-primary' : 'text-gray-300'}`} />
                  ))}
                </div>
                <span className="text-sm text-muted-foreground">{product.avgRating || product.rating?.average || 0} ({product.reviewCount || product.rating?.count || 0})</span>
              </div>

              <div className="flex items-baseline gap-3 mb-4">
                <span className="text-2xl font-bold text-primary">AED {product.price}</span>
                {product.originalPrice && (
                  <>
                    <span className="text-lg text-muted-foreground line-through">AED {product.originalPrice}</span>
                    <Badge className="bg-destructive/10 text-destructive hover:bg-destructive/20 text-xs">
                      {discountPercentage}% OFF
                    </Badge>
                  </>
                )}
              </div>
            </div>

            {/* Desktop Product Name - Hidden on Mobile */}
            <div className="hidden lg:block">
              <div className="flex items-center gap-2 mb-2">
                {product.isFeatured && (
                  <Badge variant="secondary" className="bg-primary/10 text-primary hover:bg-primary/20">
                    Bestseller
                  </Badge>
                )}
                {product.isHalal && (
                  <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                    ✓ Halal Certified
                  </Badge>
                )}
                {product.isVegan && (
                  <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                    🌱 Vegan
                  </Badge>
                )}
                {product.isCrueltyFree && (
                  <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
                    🐰 Cruelty Free
                  </Badge>
                )}
              </div>
              
              <h1 className="text-4xl font-bold text-foreground mb-2">
                {product.name}
              </h1>
              
              <p className="text-xl text-muted-foreground mb-4">{product.brand}</p>
              
              <div className="flex items-center gap-4 mb-6">
                <div className="flex items-center gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className={`h-5 w-5 ${i < Math.floor(product.avgRating || product.rating?.average || 0) ? 'fill-primary text-primary' : 'text-gray-300'}`} />
                  ))}
                </div>
                <span className="text-muted-foreground">{product.avgRating || product.rating?.average || 0} ({product.reviewCount || product.rating?.count || 0} reviews)</span>
              </div>

              <div className="flex items-baseline gap-4 mb-4">
                <span className="text-4xl font-bold text-primary">AED {product.price}</span>
                {product.originalPrice && (
                  <>
                    <span className="text-2xl text-muted-foreground line-through">AED {product.originalPrice}</span>
                    <Badge className="bg-destructive/10 text-destructive hover:bg-destructive/20">
                      Save {discountPercentage}%
                    </Badge>
                  </>
                )}
              </div>
            </div>

            {/* Stock & Availability */}
            <div className="mb-4 space-y-2">
              <div className="flex items-center gap-2">
                <div className={`w-3 h-3 rounded-full ${product.stock > 0 ? 'bg-green-500' : 'bg-red-500'}`}></div>
                <span className={`text-sm font-medium ${product.stock > 0 ? 'text-green-700' : 'text-red-700'}`}>
                  {product.stock > 0 ? `In Stock - ${product.stock} left!` : 'Out of Stock'}
                </span>
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Truck className="h-4 w-4" />
                <span>Delivery in {product.deliveryDays || 3} days</span>
              </div>
              {product.codAvailable && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CheckCircle className="h-4 w-4" />
                  <span>Available for Cash on Delivery</span>
                </div>
              )}
            </div>

            {product.shortDescription && (
              <p className="text-muted-foreground mb-6 leading-relaxed">
                {product.shortDescription}
              </p>
            )}

            {/* Variant Selector */}
            {product.variants && product.variants.length > 0 && (
              <div className="mb-6">
                <h3 className="font-bold text-foreground mb-3">Select Variant: {product.variants[selectedVariant]?.name}</h3>
                <div className="flex gap-3 flex-wrap">
                  {product.variants.map((variant, index) => (
                    <button
                      key={index}
                      onClick={() => {
                        setSelectedVariant(index);
                        // If variant has an image, switch to it
                        if (variant.image) {
                          const variantImageIndex = product.images?.findIndex(img => img === variant.image);
                          if (variantImageIndex !== -1) {
                            setSelectedImage(variantImageIndex);
                          } else {
                            setSelectedImage(-1 - index); // Use negative index for variant images
                          }
                        }
                      }}
                      className={`px-3 py-2 rounded-lg border-2 transition-all text-sm flex items-center gap-2 ${
                        selectedVariant === index ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/50'
                      }`}
                    >
                      {variant.type === 'colors' && variant.value && variant.value.startsWith('#') && (
                        <div 
                          className="w-4 h-4 rounded-full border" 
                          style={{ backgroundColor: variant.value }}
                        />
                      )}
                      {variant.image && (
                        <div className="w-4 h-4 rounded border overflow-hidden">
                          <img 
                            src={variant.image.startsWith('http') ? variant.image : `https://elissh.com${variant.image.startsWith('/') ? variant.image : '/' + variant.image}`}
                            alt={variant.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                      {variant.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity */}
            <div className="mb-6">
              <h3 className="font-bold text-foreground mb-3">Quantity</h3>
              <div className="flex items-center gap-2 border rounded-lg w-32">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="p-3 hover:bg-muted transition-colors"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="flex-1 text-center font-semibold">{quantity}</span>
                <button
                  onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                  className="p-3 hover:bg-muted transition-colors"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3 mb-6">
              <Button 
                onClick={handleAddToCart}
                disabled={addingToCart || product.stock === 0}
                className="flex-1 py-6 text-base lg:text-lg font-semibold"
              >
                <ShoppingBag className="mr-2 h-4 w-4 lg:h-5 lg:w-5" />
                {addingToCart ? 'Adding...' : product.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
              </Button>
              <Button 
                variant="outline" 
                size="icon" 
                className="py-6 px-4 lg:px-6 min-w-[48px] h-[60px]"
                onClick={handleWishlist}
                title="Add to Wishlist"
              >
                <Heart className={`h-5 w-5 ${isWishlisted ? 'fill-red-500 text-red-500' : ''}`} />
              </Button>
              <Button 
                variant="outline" 
                size="icon" 
                className="py-6 px-4 lg:px-6 min-w-[48px] h-[60px]"
                onClick={handleShare}
                title="Share Product"
              >
                <Share2 className="h-5 w-5" />
              </Button>
            </div>

            {/* Features */}
            <div className="grid grid-cols-4 gap-2">
              <Card className="bg-gradient-card">
                <CardContent className="p-3 text-center">
                  <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-2">
                    <Truck className="h-4 w-4 text-green-600" />
                  </div>
                  <p className="font-medium text-xs">Free Shipping</p>
                </CardContent>
              </Card>
              {product.codAvailable && (
                <Card className="bg-gradient-card">
                  <CardContent className="p-3 text-center">
                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-2">
                      <CheckCircle className="h-4 w-4 text-blue-600" />
                    </div>
                    <p className="font-medium text-xs">Cash on Delivery</p>
                  </CardContent>
                </Card>
              )}
              <Card className="bg-gradient-card">
                <CardContent className="p-3 text-center">
                  <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-2">
                    <RotateCcw className="h-4 w-4 text-orange-600" />
                  </div>
                  <p className="font-medium text-xs">14-Day Returns</p>
                </CardContent>
              </Card>
              <Card className="bg-gradient-card">
                <CardContent className="p-3 text-center">
                  <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-2">
                    <Shield className="h-4 w-4 text-purple-600" />
                  </div>
                  <p className="font-medium text-xs">100% Authentic</p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>

        {/* Product Details Tabs */}
        {/* Desktop Tabs */}
        <Card className="mb-16 hidden lg:block">
          <Tabs defaultValue="description" className="w-full">
            <CardHeader>
              <TabsList className="grid w-full grid-cols-6">
                <TabsTrigger value="description">Description</TabsTrigger>
                <TabsTrigger value="ingredients">Ingredients</TabsTrigger>
                <TabsTrigger value="howto">How to Use</TabsTrigger>
                <TabsTrigger value="benefits">Benefits</TabsTrigger>
                <TabsTrigger value="reviews">Reviews</TabsTrigger>
                <TabsTrigger value="gallery">Gallery</TabsTrigger>
              </TabsList>
            </CardHeader>
            <CardContent>
              <TabsContent value="description" className="space-y-4">
                <p className="text-muted-foreground leading-relaxed">
                  {product.description}
                </p>
                {product.weight && (
                  <div className="mt-4">
                    <h4 className="font-semibold mb-2">Product Details:</h4>
                    <p className="text-sm text-muted-foreground">Weight: {product.weight}g</p>
                    <p className="text-sm text-muted-foreground">SKU: {product.sku}</p>
                  </div>
                )}
              </TabsContent>
              
              <TabsContent value="ingredients" className="space-y-4">
                {product.ingredients && product.ingredients.length > 0 ? (
                  <>
                    <h4 className="font-semibold">Ingredients:</h4>
                    <div className="grid grid-cols-2 gap-2">
                      {product.ingredients.map((ingredient, index) => (
                        <div key={index} className="text-sm text-muted-foreground p-2 bg-muted/50 rounded">
                          {ingredient}
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="text-muted-foreground">No ingredients information available.</p>
                )}
              </TabsContent>
              
              <TabsContent value="howto" className="space-y-4">
                {product.howToUse ? (
                  <>
                    <h4 className="font-semibold">How to Use:</h4>
                    <p className="text-muted-foreground">{product.howToUse}</p>
                  </>
                ) : (
                  <p className="text-muted-foreground">No usage instructions available.</p>
                )}
              </TabsContent>
              
              <TabsContent value="benefits" className="space-y-4">
                {product.benefits && product.benefits.length > 0 ? (
                  <>
                    <h4 className="font-semibold">Benefits:</h4>
                    <ul className="space-y-2">
                      {product.benefits.map((benefit, index) => (
                        <li key={index} className="text-muted-foreground flex items-start gap-2">
                          <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                          {benefit}
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <p className="text-muted-foreground">No benefits information available.</p>
                )}
              </TabsContent>
              
              <TabsContent value="reviews" className="space-y-6">
                <ReviewsSection productId={id!} />
              </TabsContent>
              
              <TabsContent value="gallery" className="space-y-6">
                <UserGallerySection productId={id!} />
              </TabsContent>
            </CardContent>
          </Tabs>
        </Card>

        {/* Mobile Accordion */}
        <div className="lg:hidden mb-16">
          <h2 className="text-2xl font-bold text-foreground mb-6">Product Information</h2>
          <MobileProductTabs product={product} productId={id!} />
        </div>

        {/* Bundle Products */}
        <section className="mb-16">
          <div className="bg-gradient-card rounded-3xl p-6 lg:p-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl lg:text-3xl font-bold text-foreground mb-2">Complete Your Look</h2>
                <p className="text-muted-foreground">Bundle these products together and save more!</p>
              </div>
              <Badge className="bg-primary/10 text-primary hover:bg-primary/20">
                Bundle Deal
              </Badge>
            </div>
            
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
              {/* Current Product */}
              <div className="bg-background rounded-2xl p-3 lg:p-4 border-2 border-primary">
                <div className="relative">
                  <img 
                    src={product.images?.[0] ? `${import.meta.env.VITE_API_URL?.replace('/api', '') || 'https://elissh.com'}${product.images[0]}` : '/images/placeholder.jpg'}
                    alt={product.name}
                    className="w-full aspect-square object-cover rounded-lg mb-2 lg:mb-3"
                  />
                  <Badge className="absolute top-1 right-1 lg:top-2 lg:right-2 bg-primary text-primary-foreground text-xs">
                    Current
                  </Badge>
                </div>
                <h3 className="font-semibold text-xs lg:text-sm mb-1 line-clamp-2">{product.name}</h3>
                <p className="text-xs text-muted-foreground mb-1 lg:mb-2">{product.brand}</p>
                <p className="font-bold text-primary text-sm lg:text-base">AED {product.price}</p>
              </div>
              
              {/* Bundle Products */}
              {relatedProducts.slice(0, 2).map((bundleProduct, index) => (
                <div key={bundleProduct.id} className="bg-background rounded-2xl p-3 lg:p-4 border">
                  <div className="relative">
                    <img 
                      src={bundleProduct.images?.[0] ? `${import.meta.env.VITE_API_URL?.replace('/api', '') || 'https://elissh.com'}${bundleProduct.images[0]}` : '/images/placeholder.jpg'}
                      alt={bundleProduct.name}
                      className="w-full aspect-square object-cover rounded-lg mb-2 lg:mb-3"
                    />
                    <Badge variant="outline" className="absolute top-1 right-1 lg:top-2 lg:right-2 text-xs">
                      +{index + 1}
                    </Badge>
                  </div>
                  <h3 className="font-semibold text-xs lg:text-sm mb-1 line-clamp-2">{bundleProduct.name}</h3>
                  <p className="text-xs text-muted-foreground mb-1 lg:mb-2">{bundleProduct.brand}</p>
                  <div className="flex items-center gap-1 lg:gap-2">
                    <p className="font-bold text-primary text-sm lg:text-base">AED {bundleProduct.price}</p>
                    {bundleProduct.originalPrice && (
                      <p className="text-xs text-muted-foreground line-through">AED {bundleProduct.originalPrice}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
            
            {/* Bundle Summary */}
            <div className="mt-4 lg:mt-6 p-3 lg:p-4 bg-primary/5 rounded-2xl border border-primary/20">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-3 lg:mb-4">
                <div className="mb-2 lg:mb-0">
                  <h3 className="font-bold text-base lg:text-lg">Bundle Price</h3>
                  <p className="text-xs lg:text-sm text-muted-foreground">Save when you buy together</p>
                </div>
                <div className="text-left lg:text-right">
                  <div className="flex items-center gap-2">
                    <span className="text-xs lg:text-sm text-muted-foreground line-through">
                      AED {(parseFloat(product.price) + relatedProducts.slice(0, 2).reduce((sum, p) => sum + parseFloat(p.price), 0)).toFixed(2)}
                    </span>
                    <span className="text-lg lg:text-2xl font-bold text-primary">
                      AED {((parseFloat(product.price) + relatedProducts.slice(0, 2).reduce((sum, p) => sum + parseFloat(p.price), 0)) * 0.9).toFixed(2)}
                    </span>
                  </div>
                  <Badge className="bg-green-100 text-green-700 hover:bg-green-200 text-xs">
                    Save 10%
                  </Badge>
                </div>
              </div>
              
              <div className="flex flex-col lg:flex-row gap-2 lg:gap-3">
                <Button className="flex-1 text-sm lg:text-base" size="lg" onClick={handleBundleAddToCart} disabled={addingToCart}>
                  <ShoppingBag className="mr-2 h-3 w-3 lg:h-4 lg:w-4" />
                  {addingToCart ? 'Adding...' : 'Add Bundle to Cart'}
                </Button>
                <Button variant="outline" className="flex-1 lg:flex-none text-sm lg:text-base" size="lg">
                  <Heart className="mr-2 h-3 w-3 lg:h-4 lg:w-4" />
                  Save Bundle
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="mb-16">
            <h2 className="text-3xl font-bold text-foreground mb-8">You May Also Like</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
              {relatedProducts.map((relatedProduct) => (
                <ProductCard key={relatedProduct.id} {...relatedProduct} />
              ))}
            </div>
          </section>
        )}

        {/* Upselling Section */}
        <section className="mb-16">
          <div className="bg-gradient-to-r from-primary/5 to-secondary/5 rounded-3xl p-6 lg:p-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl lg:text-3xl font-bold text-foreground mb-2">Upgrade Your Choice</h2>
                <p className="text-muted-foreground">Premium alternatives with enhanced benefits</p>
              </div>
              <Badge className="bg-gradient-to-r from-primary to-secondary text-white">
                Premium
              </Badge>
            </div>
            
            <div className="grid lg:grid-cols-2 gap-6">
              {relatedProducts.slice(0, 2).map((upsellProduct) => {
                const isUpgrade = parseFloat(upsellProduct.price) > parseFloat(product.price);
                const priceDiff = isUpgrade ? (parseFloat(upsellProduct.price) - parseFloat(product.price)).toFixed(2) : null;
                
                return (
                  <div key={upsellProduct.id} className="bg-background rounded-2xl p-6 border border-primary/20 relative">
                    {isUpgrade && (
                      <Badge className="absolute top-4 right-4 bg-primary text-primary-foreground">
                        Upgrade
                      </Badge>
                    )}
                    
                    <div className="flex gap-4">
                      <img 
                        src={upsellProduct.images?.[0] ? `${import.meta.env.VITE_API_URL?.replace('/api', '') || 'https://elissh.com'}${upsellProduct.images[0]}` : '/images/placeholder.jpg'}
                        alt={upsellProduct.name}
                        className="w-20 h-20 object-cover rounded-lg flex-shrink-0"
                      />
                      
                      <div className="flex-1">
                        <h3 className="font-bold text-lg mb-1">{upsellProduct.name}</h3>
                        <p className="text-sm text-muted-foreground mb-2">{upsellProduct.brand}</p>
                        
                        <div className="flex items-center gap-2 mb-3">
                          <span className="text-xl font-bold text-primary">AED {upsellProduct.price}</span>
                          {isUpgrade && priceDiff && (
                            <span className="text-sm text-green-600 bg-green-50 px-2 py-1 rounded">
                              +AED {priceDiff} more
                            </span>
                          )}
                        </div>
                        
                        <div className="flex gap-2">
                          <Button size="sm" className="flex-1" onClick={() => handleUpgradeNow(upsellProduct)}>
                            <ShoppingBag className="mr-1 h-3 w-3" />
                            Upgrade Now
                          </Button>
                          <Button variant="outline" size="sm">
                            <Heart className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Cross-selling Section */}
        <section className="mb-16">
          <div className="bg-gradient-to-r from-secondary/5 to-accent/5 rounded-3xl p-6 lg:p-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl lg:text-3xl font-bold text-foreground mb-2">Complete Your Routine</h2>
                <p className="text-muted-foreground">Complementary products that work perfectly together</p>
              </div>
              <Badge variant="outline" className="border-secondary text-secondary">
                Recommended
              </Badge>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {relatedProducts.slice(2, 5).map((crossSellProduct, index) => {
                const routineSteps = ['Step 1: Prep', 'Step 2: Apply', 'Step 3: Finish'];
                
                return (
                  <div key={crossSellProduct.id} className="bg-background rounded-2xl p-4 border">
                    <div className="relative mb-4">
                      <img 
                        src={crossSellProduct.images?.[0] ? `${import.meta.env.VITE_API_URL?.replace('/api', '') || 'https://elissh.com'}${crossSellProduct.images[0]}` : '/images/placeholder.jpg'}
                        alt={crossSellProduct.name}
                        className="w-full aspect-square object-cover rounded-lg"
                      />
                      <Badge variant="secondary" className="absolute top-2 left-2">
                        {routineSteps[index] || `Step ${index + 1}`}
                      </Badge>
                    </div>
                    
                    <h3 className="font-semibold mb-1">{crossSellProduct.name}</h3>
                    <p className="text-sm text-muted-foreground mb-2">{crossSellProduct.brand}</p>
                    
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-bold text-primary">AED {crossSellProduct.price}</span>
                      <div className="flex items-center gap-1">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} className={`h-3 w-3 ${i < 4 ? 'fill-primary text-primary' : 'text-gray-300'}`} />
                        ))}
                      </div>
                    </div>
                    
                    <div className="flex gap-2">
                      <Button size="sm" className="flex-1" onClick={() => handleAddToRoutine(crossSellProduct)}>
                        <Plus className="mr-1 h-3 w-3" />
                        Add to Routine
                      </Button>
                      <Button variant="outline" size="sm">
                        <Heart className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
            
            {/* Cross-sell Bundle Option */}
            <div className="mt-6 p-4 bg-secondary/10 rounded-2xl border border-secondary/20">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-lg">Complete Routine Bundle</h3>
                  <p className="text-sm text-muted-foreground">Get all 3 products together</p>
                </div>
                <div className="text-right">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground line-through">
                      AED {relatedProducts.slice(2, 5).reduce((sum, p) => sum + parseFloat(p.price), 0).toFixed(2)}
                    </span>
                    <span className="text-xl font-bold text-secondary">
                      AED {(relatedProducts.slice(2, 5).reduce((sum, p) => sum + parseFloat(p.price), 0) * 0.85).toFixed(2)}
                    </span>
                  </div>
                  <Badge className="bg-secondary/10 text-secondary">
                    Save 15%
                  </Badge>
                </div>
              </div>
              
              <Button className="w-full mt-4" variant="outline" onClick={handleCompleteRoutine} disabled={addingToCart}>
                <ShoppingBag className="mr-2 h-4 w-4" />
                {addingToCart ? 'Adding...' : 'Add Complete Routine'}
              </Button>
            </div>
          </div>
        </section>

        {/* Recently Viewed Products */}
        {recentlyViewed.length > 1 && (
          <section className="mb-16">
            <h2 className="text-3xl font-bold text-foreground mb-8">Recently Viewed</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
              {recentlyViewed.slice(1, 5).map((recentProduct) => (
                <ProductCard key={recentProduct.id} {...recentProduct} />
              ))}
            </div>
          </section>
        )}
      </div>

      <Footer />
    </div>
  );
};

export default DynamicProductDetailPage;
