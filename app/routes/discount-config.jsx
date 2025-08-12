import React, { useState, useEffect } from 'react';
import { json } from '@shopify/remix-utils';
import { useLoaderData, useSubmit } from '@remix-run/react';
import { authenticate } from '../shopify.server';

export const loader = async ({ request }) => {
  const { admin } = await authenticate.admin(request);
  
  try {
    // 获取商品列表
    const productsResponse = await admin.graphql(`
      query GetProducts($first: Int!) {
        products(first: $first) {
          edges {
            node {
              id
              title
              handle
              priceRangeV2 {
                minVariantPrice {
                  amount
                  currencyCode
                }
              }
              images(first: 1) {
                edges {
                  node {
                    url
                    altText
                  }
                }
              }
            }
          }
        }
      }
    `, {
      variables: {
        first: 50
      }
    });

    const productsData = await productsResponse.json();
    return json({ products: productsData.data.products.edges });
  } catch (error) {
    console.error('Error fetching products:', error);
    return json({ products: [], error: error.message });
  }
};

export const action = async ({ request }) => {
  const { admin } = await authenticate.admin(request);
  const formData = await request.formData();
  const action = formData.get('action');

  if (action === 'test-discount') {
    const cartData = formData.get('cartData');
    const discountRules = formData.get('discountRules');
    
    try {
      // 这里可以调用你的折扣函数进行测试
      // 实际部署时，这会调用 Shopify Functions
      const testResult = testDiscountFunction(JSON.parse(cartData), JSON.parse(discountRules));
      return json({ success: true, result: testResult });
    } catch (error) {
      return json({ success: false, error: error.message });
    }
  }

  return json({ success: false, error: 'Invalid action' });
};

// 测试折扣函数（模拟）
function testDiscountFunction(cartData, discountRules) {
  const operations = [];
  
  // 应用订单折扣
  if (discountRules.orderDiscount && cartData.subtotal >= discountRules.orderThreshold) {
    operations.push({
      type: 'order_discount',
      percentage: discountRules.orderPercentage,
      message: `${discountRules.orderPercentage}% OFF - 订单满${cartData.currency}${discountRules.orderThreshold}`
    });
  }
  
  // 应用商品折扣
  discountRules.productDiscounts.forEach(rule => {
    const matchingProducts = cartData.lines.filter(line => 
      rule.productIds.includes(line.productId)
    );
    
    if (matchingProducts.length > 0) {
      operations.push({
        type: 'product_discount',
        productIds: rule.productIds,
        percentage: rule.percentage,
        message: `${rule.percentage}% OFF - 指定商品`
      });
    }
  });
  
  return { operations, totalDiscount: calculateTotalDiscount(cartData, operations) };
}

function calculateTotalDiscount(cartData, operations) {
  let totalDiscount = 0;
  
  operations.forEach(op => {
    if (op.type === 'order_discount') {
      totalDiscount += (cartData.subtotal * op.percentage / 100);
    } else if (op.type === 'product_discount') {
      const productLines = cartData.lines.filter(line => 
        op.productIds.includes(line.productId)
      );
      productLines.forEach(line => {
        totalDiscount += (line.subtotal * op.percentage / 100);
      });
    }
  });
  
  return totalDiscount;
}

export default function DiscountConfig() {
  const { products, error } = useLoaderData();
  const submit = useSubmit();
  
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [discountRules, setDiscountRules] = useState({
    orderDiscount: false,
    orderThreshold: 100,
    orderPercentage: 10,
    productDiscounts: []
  });
  const [testCart, setTestCart] = useState({
    lines: [],
    subtotal: 0,
    currency: 'USD'
  });
  const [testResult, setTestResult] = useState(null);

  const handleProductSelect = (productId, checked) => {
    if (checked) {
      setSelectedProducts(prev => [...prev, productId]);
    } else {
      setSelectedProducts(prev => prev.filter(id => id !== productId));
    }
  };

  const addProductDiscount = () => {
    if (selectedProducts.length === 0) return;
    
    setDiscountRules(prev => ({
      ...prev,
      productDiscounts: [
        ...prev.productDiscounts,
        {
          id: Date.now(),
          productIds: [...selectedProducts],
          percentage: 15
        }
      ]
    }));
    setSelectedProducts([]);
  };

  const removeProductDiscount = (id) => {
    setDiscountRules(prev => ({
      ...prev,
      productDiscounts: prev.productDiscounts.filter(d => d.id !== id)
    }));
  };

  const updateProductDiscount = (id, field, value) => {
    setDiscountRules(prev => ({
      ...prev,
      productDiscounts: prev.productDiscounts.map(d => 
        d.id === id ? { ...d, [field]: value } : d
      )
    }));
  };

  const addToTestCart = (product) => {
    const existingLine = testCart.lines.find(line => line.productId === product.id);
    
    if (existingLine) {
      setTestCart(prev => ({
        ...prev,
        lines: prev.lines.map(line => 
          line.productId === product.id 
            ? { ...line, quantity: line.quantity + 1, subtotal: (line.quantity + 1) * parseFloat(product.priceRangeV2.minVariantPrice.amount) }
            : line
        )
      }));
    } else {
      const newLine = {
        productId: product.id,
        title: product.title,
        quantity: 1,
        price: parseFloat(product.priceRangeV2.minVariantPrice.amount),
        subtotal: parseFloat(product.priceRangeV2.minVariantPrice.amount)
      };
      
      setTestCart(prev => ({
        ...prev,
        lines: [...prev.lines, newLine]
      }));
    }
    
    // 更新总金额
    updateTestCartTotal();
  };

  const updateTestCartTotal = () => {
    const total = testCart.lines.reduce((sum, line) => sum + line.subtotal, 0);
    setTestCart(prev => ({ ...prev, subtotal: total }));
  };

  const testDiscount = () => {
    if (testCart.lines.length === 0) {
      alert('请先添加商品到测试购物车');
      return;
    }
    
    const formData = new FormData();
    formData.append('action', 'test-discount');
    formData.append('cartData', JSON.stringify(testCart));
    formData.append('discountRules', JSON.stringify(discountRules));
    
    submit(formData, { method: 'post' });
  };

  useEffect(() => {
    updateTestCartTotal();
  }, [testCart.lines]);

  if (error) {
    return <div className="error">Error: {error}</div>;
  }

  return (
    <div className="discount-config">
      <div className="header">
        <h1>折扣配置</h1>
        <p>配置折扣规则并在测试环境中运行</p>
      </div>

      <div className="config-section">
        <h2>订单折扣配置</h2>
        <div className="form-group">
          <label>
            <input
              type="checkbox"
              checked={discountRules.orderDiscount}
              onChange={(e) => setDiscountRules(prev => ({ ...prev, orderDiscount: e.target.checked }))}
            />
            启用订单折扣
          </label>
        </div>
        
        {discountRules.orderDiscount && (
          <div className="form-row">
            <div className="form-group">
              <label>订单阈值</label>
              <input
                type="number"
                value={discountRules.orderThreshold}
                onChange={(e) => setDiscountRules(prev => ({ ...prev, orderThreshold: parseFloat(e.target.value) }))}
                min="0"
                step="0.01"
              />
            </div>
            <div className="form-group">
              <label>折扣百分比</label>
              <input
                type="number"
                value={discountRules.orderPercentage}
                onChange={(e) => setDiscountRules(prev => ({ ...prev, orderPercentage: parseFloat(e.target.value) }))}
                min="0"
                max="100"
                step="0.1"
              />
              %
            </div>
          </div>
        )}
      </div>

      <div className="config-section">
        <h2>商品折扣配置</h2>
        <div className="product-selector">
          <h3>选择商品</h3>
          <div className="products-grid">
            {products.map(({ node: product }) => (
              <div key={product.id} className="product-card">
                <div className="product-image">
                  {product.images.edges[0] && (
                    <img 
                      src={product.images.edges[0].node.url} 
                      alt={product.images.edges[0].node.altText || product.title}
                    />
                  )}
                </div>
                <div className="product-info">
                  <h4>{product.title}</h4>
                  <p className="price">
                    {product.priceRangeV2.minVariantPrice.currencyCode} 
                    {product.priceRangeV2.minVariantPrice.amount}
                  </p>
                  <label>
                    <input
                      type="checkbox"
                      checked={selectedProducts.includes(product.id)}
                      onChange={(e) => handleProductSelect(product.id, e.target.checked)}
                    />
                    选择
                  </label>
                </div>
              </div>
            ))}
          </div>
          
          <button 
            className="btn btn-primary"
            onClick={addProductDiscount}
            disabled={selectedProducts.length === 0}
          >
            添加商品折扣规则
          </button>
        </div>

        <div className="discount-rules">
          <h3>商品折扣规则</h3>
          {discountRules.productDiscounts.map(rule => (
            <div key={rule.id} className="discount-rule">
              <div className="rule-header">
                <span>商品折扣 #{rule.id}</span>
                <button 
                  className="btn btn-danger btn-sm"
                  onClick={() => removeProductDiscount(rule.id)}
                >
                  删除
                </button>
              </div>
              <div className="rule-content">
                <div className="form-group">
                  <label>折扣百分比</label>
                  <input
                    type="number"
                    value={rule.percentage}
                    onChange={(e) => updateProductDiscount(rule.id, 'percentage', parseFloat(e.target.value))}
                    min="0"
                    max="100"
                    step="0.1"
                  />
                  %
                </div>
                <div className="selected-products">
                  <strong>已选商品：</strong>
                  {rule.productIds.map(id => {
                    const product = products.find(p => p.node.id === id)?.node;
                    return product ? product.title : id;
                  }).join(', ')}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="config-section">
        <h2>测试环境</h2>
        <div className="test-cart">
          <h3>测试购物车</h3>
          <div className="cart-items">
            {testCart.lines.map((line, index) => (
              <div key={index} className="cart-item">
                <span>{line.title}</span>
                <span>数量: {line.quantity}</span>
                <span>单价: {line.price}</span>
                <span>小计: {line.subtotal}</span>
              </div>
            ))}
          </div>
          
          <div className="cart-total">
            <strong>总金额: {testCart.currency} {testCart.subtotal.toFixed(2)}</strong>
          </div>
          
          <button 
            className="btn btn-success"
            onClick={testDiscount}
            disabled={testCart.lines.length === 0}
          >
            测试折扣
          </button>
        </div>

        {testResult && (
          <div className="test-result">
            <h3>测试结果</h3>
            <div className="result-content">
              <h4>应用的折扣：</h4>
              {testResult.operations.map((op, index) => (
                <div key={index} className="operation">
                  <strong>{op.type === 'order_discount' ? '订单折扣' : '商品折扣'}:</strong> {op.message}
                </div>
              ))}
              <div className="total-discount">
                <strong>总折扣金额: {testCart.currency} {testResult.totalDiscount.toFixed(2)}</strong>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
