import { Heart, ShoppingBag, Star } from "lucide-react";
import { Button } from "./ui/button";
import { Link } from "react-router-dom";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { getImageUrl } from "@/lib/imageUtils";

interface ProductCardProps {
  product?: {
    id: number;
    name: string;
    brand: string;
    price: number;
    originalPrice?: number;
    images: string[];
    rating: { average: number; count: number };
    isOnSale: boolean;
    category?: { name: string };
  };
  // Legacy props for backward compatibility
  id?: number;
  image?: string;
  images?: string[];
  name?: string;
  brand?: string;
  price?: number | string;
  originalPrice?: number | string;
  rating?: number;
  reviews?: number;
  badge?: string;
  viewMode?: 'grid' | 'list';
}

export const ProductCard = ({
  product,
  // Legacy props
  id,
  image,
  images,
  name,
  brand,
  price,
  originalPrice,
  rating,
  reviews,
  badge,
  viewMode = 'grid',
}: ProductCardProps) => {
  try {
    // Use product prop if available, otherwise use legacy props
    const productData = product || {
      id: id || 1,
      name: name || '',
      brand: brand || '',
      price: typeof price === 'string' ? parseFloat(price) : (price || 0),
      originalPrice: typeof originalPrice === 'string' ? parseFloat(originalPrice) : originalPrice,
      images: images || (image ? [image] : []),
      rating: { average: rating || 0, count: reviews || 0 },
      isOnSale: !!originalPrice
    };
    
    // Ensure price is a valid number
    const safePrice = typeof productData.price === 'number' && !isNaN(productData.price) ? productData.price : 0;
    const safeOriginalPrice = typeof productData.originalPrice === 'number' && !isNaN(productData.originalPrice) ? productData.originalPrice : undefined;
    
    // Ensure required fields exist
    if (!productData.name || !productData.brand) {
      console.error('ProductCard: Missing required product data', productData);
      return null;
    }
  
  const displayImage = productData.images && productData.images.length > 0 ? productData.images[0] : null;
  const imageUrl = getImageUrl(displayImage);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const discount = safeOriginalPrice ? Math.round(((safeOriginalPrice - safePrice) / safeOriginalPrice) * 100) : 0;

  useEffect(() => {
    checkWishlistStatus();
  }, [productData.id]);

  const checkWishlistStatus = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/wishlist`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      const data = await response.json();
      if (data.success && data.wishlist.items) {
        const isInWishlist = data.wishlist.items.some(item => item.productId === productData.id);
        setIsWishlisted(isInWishlist);
      }
    } catch (error) {
      console.error('Failed to check wishlist status:', error);
    }
  };

  const handleQuickAdd = async () => {
    try {
      setLoading(true);
      
      const token = localStorage.getItem('token');
      
      if (!token) {
        // Guest user - handle with localStorage
        const guestCart = JSON.parse(localStorage.getItem('guestCart') || '[]');
        const existingItemIndex = guestCart.findIndex(item => item.id === productData.id);
        
        if (existingItemIndex > -1) {
          guestCart[existingItemIndex].quantity += 1;
        } else {
          guestCart.push({
            id: productData.id,
            name: productData.name,
            brand: productData.brand,
            price: safePrice,
            image: getImageUrl(imageUrl),
            quantity: 1
          });
        }
        
        localStorage.setItem('guestCart', JSON.stringify(guestCart));
        window.dispatchEvent(new CustomEvent('cartUpdated'));
        
        toast({
          title: 'Added to Cart',
          description: `${productData.name} has been added to your cart`
        });
        return;
      }
      
      // Logged in user - use API
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/cart/add`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          productId: productData.id,
          quantity: 1
        })
      });
      
      const data = await response.json();
      
      if (data.success) {
        window.dispatchEvent(new CustomEvent('cartUpdated'));
        toast({
          title: 'Added to Cart',
          description: `${productData.name} has been added to your cart`
        });
      } else {
        toast({
          title: 'Error',
          description: data.message || 'Failed to add item to cart',
          variant: 'destructive'
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to add item to cart',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const toggleWishlist = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        toast({
          title: 'Login Required',
          description: 'Please login to add items to wishlist',
          variant: 'destructive'
        });
        return;
      }

      setLoading(true);
      const url = isWishlisted 
        ? `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/wishlist/remove/${productData.id}`
        : `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/wishlist/add/${productData.id}`;
      
      const method = isWishlisted ? 'DELETE' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      const data = await response.json();
      
      if (data.success) {
        setIsWishlisted(!isWishlisted);
        window.dispatchEvent(new CustomEvent('wishlistUpdated'));
        toast({
          title: isWishlisted ? 'Removed from Wishlist' : 'Added to Wishlist',
          description: isWishlisted ? 'Item removed from your wishlist' : 'Item added to your wishlist'
        });
      } else {
        toast({
          title: 'Error',
          description: data.message || 'Failed to update wishlist',
          variant: 'destructive'
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update wishlist',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Link to={`/product/${productData.id}`} className="block">
      <div className={`group relative bg-card rounded overflow-hidden shadow-soft hover:shadow-elevated transition-all duration-300 hover:-translate-y-1 ${
        viewMode === 'list' ? 'flex' : ''
      }`}>
      {/* Image Container */}
      <div className={`relative overflow-hidden bg-gradient-card ${
        viewMode === 'list' ? 'w-48 h-48 flex-shrink-0' : 'aspect-square'
      }`}>
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={productData.name}
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
            onError={(e) => {
              console.error('Image failed to load:', imageUrl);
              const target = e.target as HTMLImageElement;
              const nextElement = target.nextElementSibling as HTMLElement;
              target.style.display = 'none';
              if (nextElement) nextElement.style.display = 'flex';
            }}
          />
        ) : null}
        <div className={`${imageUrl ? 'hidden' : 'flex'} items-center justify-center w-full h-full text-gray-400`}>
          <ShoppingBag className="h-12 w-12" />
        </div>
        
        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-2">
          {badge && (
            <span className="bg-primary text-primary-foreground px-3 py-1 rounded text-xs font-semibold">
              {badge}
            </span>
          )}
          {discount > 0 && (
            <span className="bg-destructive text-destructive-foreground px-3 py-1 rounded text-xs font-semibold">
              {discount}% OFF
            </span>
          )}
        </div>

        {/* Wishlist Button */}
        <button
          onClick={(e) => {
            e.preventDefault();
            toggleWishlist();
          }}
          disabled={loading}
          className="absolute top-3 right-3 bg-white/90 hover:bg-white p-2 rounded shadow-soft transition-all disabled:opacity-50"
        >
          <Heart
            className={`h-5 w-5 ${
              isWishlisted ? "fill-primary text-primary" : "text-foreground"
            }`}
          />
        </button>

        {/* Quick Add - Shows on Hover */}
        {viewMode === 'grid' && (
          <div className="absolute bottom-0 left-0 right-0 translate-y-full group-hover:translate-y-0 transition-transform duration-300 p-3">
            <Button 
              onClick={(e) => {
                e.preventDefault();
                handleQuickAdd();
              }}
              disabled={loading}
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-glow disabled:opacity-50"
            >
              <ShoppingBag className="h-4 w-4 mr-2" />
              {loading ? 'Adding...' : 'Quick Add'}
            </Button>
          </div>
        )}
      </div>

      {/* Content */}
      <div className={`p-4 ${viewMode === 'list' ? 'flex-1' : ''}`}>
        <p className="text-xs text-muted-foreground font-medium mb-1">{productData.brand}</p>
        <h3 className="font-semibold text-foreground mb-2 line-clamp-2 min-h-[2.5rem]">
          {productData.name}
        </h3>

        {/* Rating */}
        <div className="flex items-center gap-1 mb-3">
          <div className="flex">
            {[...Array(5)].map((_, i) => (
              <Star
                key={i}
                className={`h-3 w-3 ${
                  i < Math.floor(productData.rating.average)
                    ? "fill-primary text-primary"
                    : "text-border"
                }`}
              />
            ))}
          </div>
          <span className="text-xs text-muted-foreground">({productData.rating.count})</span>
        </div>

        {/* Price */}
        <div className="flex items-center gap-2">
          <span className="text-lg font-bold text-primary">
            AED {safePrice.toFixed(2)}
          </span>
          {safeOriginalPrice && (
            <span className="text-sm text-muted-foreground line-through">
              AED {safeOriginalPrice.toFixed(2)}
            </span>
          )}
        </div>
        <p className="text-xs text-muted-foreground mt-1">(incl. VAT)</p>
        
        {/* List view add to cart button */}
        {viewMode === 'list' && (
          <Button 
            onClick={(e) => {
              e.preventDefault();
              handleQuickAdd();
            }}
            disabled={loading}
            className="mt-4 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold disabled:opacity-50"
          >
            <ShoppingBag className="h-4 w-4 mr-2" />
            {loading ? 'Adding...' : 'Add to Cart'}
          </Button>
        )}
      </div>
    </div>
    </Link>
  );
  } catch (error) {
    console.error('ProductCard error:', error);
    return (
      <div className="bg-card rounded p-4 text-center">
        <p className="text-muted-foreground">Product unavailable</p>
      </div>
    );
  }
};
