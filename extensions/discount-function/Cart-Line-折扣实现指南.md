# Shopify Cart-Line 折扣实现指南

## 概述

本指南详细说明如何在 Shopify 折扣函数中实现购物车商品行（cart_line）的折扣功能，包括多种折扣策略和实现方法。

## 折扣类型

### 1. 订单级别折扣（Order Discount）
- 基于整个购物车的总金额
- 适用于整个订单的百分比折扣
- 示例：订单满$200打85折

### 2. 商品级别折扣（Product Discount）
- 针对特定购物车商品行
- 基于商品数量或金额的折扣
- 示例：购买3件以上打85折

## 实现策略

### 订单折扣策略

```javascript
function createOrderDiscount(cart) {
  const subtotal = parseFloat(cart.cost.subtotalAmount.amount);
  
  if (subtotal >= 200) {
    return 15; // 15% 折扣
  } else if (subtotal >= 100) {
    return 10; // 10% 折扣
  } else if (subtotal >= 50) {
    return 5;  // 5% 折扣
  }
  
  return 0;
}
```

### 商品折扣策略

#### 策略1：数量折扣
```javascript
// 基于购买数量
if (quantity >= 5) {
  discountPercentage = 25; // 25% OFF
} else if (quantity >= 3) {
  discountPercentage = 15; // 15% OFF
} else if (quantity >= 2) {
  discountPercentage = 10; // 10% OFF
}
```

#### 策略2：金额折扣
```javascript
// 基于商品金额
if (lineSubtotal >= 100) {
  discountPercentage = 20; // 20% OFF
} else if (lineSubtotal >= 50) {
  discountPercentage = 15; // 15% OFF
} else if (lineSubtotal >= 25) {
  discountPercentage = 10; // 10% OFF
}
```

#### 策略3：固定金额折扣
```javascript
// 固定金额折扣
if (lineSubtotal >= 100) {
  fixedAmount = 20; // $20 OFF
} else if (lineSubtotal >= 50) {
  fixedAmount = 10; // $10 OFF
}
```

## GraphQL 查询结构

### 输入查询（cart_lines_discounts_generate_run.graphql）
```graphql
query CartInput {
  cart {
    lines {
      id
      quantity
      cost {
        subtotalAmount {
          amount
          currencyCode
        }
      }
    }
    cost {
      subtotalAmount {
        amount
        currencyCode
      }
    }
  }
  discount {
    discountClasses
  }
}
```

### 输出结构
```javascript
{
  operations: [
    {
      orderDiscountsAdd: {
        candidates: [
          {
            message: "15% OFF - 订单满$200",
            targets: [
              {
                orderSubtotal: {
                  excludedCartLineIds: []
                }
              }
            ],
            value: {
              percentage: {
                value: 15
              }
            }
          }
        ],
        selectionStrategy: "FIRST"
      }
    },
    {
      productDiscountsAdd: {
        candidates: [
          {
            message: "25% OFF - 购买5件以上",
            targets: [
              {
                cartLine: {
                  id: "gid://shopify/CartLine/3"
                }
              }
            ],
            value: {
              percentage: {
                value: 25
              }
            }
          }
        ],
        selectionStrategy: "FIRST"
      }
    }
  ]
}
```

## 测试方法

### 1. 使用测试输入文件
```bash
cd extensions/discount-function
npm run preview -- --input test-input.json
```

### 2. 测试输入数据示例
```json
{
  "cart": {
    "lines": [
      {
        "id": "gid://shopify/CartLine/1",
        "quantity": 3,
        "cost": {
          "subtotalAmount": {
            "amount": "75.00",
            "currencyCode": "USD"
          }
        }
      }
    ],
    "cost": {
      "subtotalAmount": {
        "amount": "275.00",
        "currencyCode": "USD"
      }
    }
  },
  "discount": {
    "discountClasses": ["ORDER", "PRODUCT"]
  }
}
```

## 高级功能

### 1. 条件折扣
```javascript
// 检查商品标签
if (line.merchandise.product.hasTags(["sale", "clearance"])) {
  discountPercentage = 30;
}
```

### 2. 会员折扣
```javascript
// 检查客户信息
if (cart.buyerIdentity.customer) {
  const customer = cart.buyerIdentity.customer;
  if (customer.hasTags(["VIP", "Premium"])) {
    discountPercentage += 10; // 额外10%折扣
  }
}
```

### 3. 时间限制折扣
```javascript
// 检查当前时间
const now = new Date();
if (now.getHours() >= 9 && now.getHours() <= 17) {
  discountPercentage = 15; // 工作时间折扣
}
```

## 部署步骤

1. **构建函数**
```bash
npm run build
```

2. **部署到 Shopify**
```bash
npm run shopify app deploy
```

3. **在 Shopify 后台配置**
   - 进入 Shopify 后台
   - 导航到"折扣"页面
   - 创建新折扣
   - 选择"函数"类型
   - 选择你的折扣函数

## 注意事项

1. **折扣组合规则**：确保折扣不会相互冲突
2. **性能优化**：避免在函数中进行复杂计算
3. **错误处理**：添加适当的错误处理机制
4. **测试覆盖**：确保所有折扣策略都经过测试

## 常见问题

### Q: 如何实现阶梯折扣？
A: 使用 if-else 条件判断不同金额区间，应用不同折扣率。

### Q: 如何排除特定商品？
A: 在 `excludedCartLineIds` 数组中添加要排除的商品行ID。

### Q: 如何实现买一送一？
A: 使用 `appliesToEachItem: true` 参数，并设置适当的折扣逻辑。

## 参考资源

- [Shopify Functions 官方文档](https://shopify.dev/docs/apps/functions)
- [折扣 API 参考](https://shopify.dev/docs/api/functions/reference/discount)
- [GraphQL 模式文档](https://shopify.dev/docs/api/functions/reference/discount/graphql) 