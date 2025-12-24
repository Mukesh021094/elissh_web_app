import { useState } from 'react';
import { ChevronDown, ChevronUp, CheckCircle } from 'lucide-react';
import ReviewsSection from './ReviewsSection';
import UserGallerySection from './UserGallerySection';

interface MobileProductTabsProps {
  product: any;
  productId: string;
}

const MobileProductTabs = ({ product, productId }: MobileProductTabsProps) => {
  const [openTab, setOpenTab] = useState<string | null>(null);

  const toggleTab = (tabName: string) => {
    setOpenTab(openTab === tabName ? null : tabName);
  };

  const tabs = [
    {
      id: 'description',
      title: 'Description',
      content: (
        <div className="space-y-4">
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
        </div>
      )
    },
    {
      id: 'ingredients',
      title: 'Ingredients',
      content: (
        <div className="space-y-4">
          {product.ingredients && product.ingredients.length > 0 ? (
            <>
              <h4 className="font-semibold">Ingredients:</h4>
              <div className="space-y-2">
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
        </div>
      )
    },
    {
      id: 'howto',
      title: 'How to Use',
      content: (
        <div className="space-y-4">
          {product.howToUse ? (
            <>
              <h4 className="font-semibold">How to Use:</h4>
              <p className="text-muted-foreground">{product.howToUse}</p>
            </>
          ) : (
            <p className="text-muted-foreground">No usage instructions available.</p>
          )}
        </div>
      )
    },
    {
      id: 'benefits',
      title: 'Benefits',
      content: (
        <div className="space-y-4">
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
        </div>
      )
    },
    {
      id: 'reviews',
      title: 'Reviews',
      content: <ReviewsSection productId={productId} />
    },
    {
      id: 'gallery',
      title: 'Gallery',
      content: <UserGallerySection productId={productId} />
    }
  ];

  return (
    <div className="space-y-2">
      {tabs.map((tab) => (
        <div key={tab.id} className="border border-border rounded-lg">
          <button
            onClick={() => toggleTab(tab.id)}
            className="w-full flex items-center justify-between p-4 text-left hover:bg-muted/50 transition-colors"
          >
            <span className="font-medium">{tab.title}</span>
            {openTab === tab.id ? (
              <ChevronUp className="h-5 w-5 text-muted-foreground" />
            ) : (
              <ChevronDown className="h-5 w-5 text-muted-foreground" />
            )}
          </button>
          {openTab === tab.id && (
            <div className="p-4 pt-0 border-t border-border">
              {tab.content}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default MobileProductTabs;