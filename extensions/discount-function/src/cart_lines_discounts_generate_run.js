import {
  DiscountClass,
  OrderDiscountSelectionStrategy,
  ProductDiscountSelectionStrategy,
} from '../generated/api';


/**
  * @typedef {import("../generated/api").CartInput} RunInput
  * @typedef {import("../generated/api").CartLinesDiscountsGenerateRunResult} CartLinesDiscountsGenerateRunResult
  */

/**
  * @param {RunInput} input
  * @returns {CartLinesDiscountsGenerateRunResult}
  */

export function cartLinesDiscountsGenerateRun(input) {
  if (!input.cart.lines.length) {
    throw new Error('No cart lines found');
  }

  const hasOrderDiscountClass = input.discount.discountClasses.includes(
    DiscountClass.Order,
  );
  const hasProductDiscountClass = input.discount.discountClasses.includes(
    DiscountClass.Product,
  );

  if (!hasOrderDiscountClass && !hasProductDiscountClass) {
    return {operations: []};
  }

  const maxCartLine = input.cart.lines.reduce((maxLine, line) => {
    if (line.cost.subtotalAmount.amount > maxLine.cost.subtotalAmount.amount) {
      return line;
    }
    return maxLine;
  }, input.cart.lines[0]);

  const operations = [];

  if (hasOrderDiscountClass) {
    const orderDiscount = createOrderDiscount(input.cart);
    if (orderDiscount) {
      operations.push(orderDiscount);
    }
  }

  if (hasProductDiscountClass) {
    // 为每个购物车商品行创建折扣
    const productDiscounts = createProductDiscounts(input.cart);
    if (productDiscounts.length > 0) {
      operations.push(...productDiscounts);
    }
  }

  return {
    operations,
  };
}

/**
 * 创建订单级别折扣
 * @param {Object} cart - 购物车对象
 * @returns {Object|null} 订单折扣操作
 */
function createOrderDiscount(cart) {
  const subtotal = parseFloat(cart.cost.subtotalAmount.amount);
  const currencyCode = cart.cost.subtotalAmount.currencyCode;
  
  // 根据货币调整折扣阈值
  const thresholds = getCurrencyThresholds(currencyCode);
  
  // 订单折扣策略
  let discountPercentage = 0;
  let message = '';

  if (subtotal >= thresholds.high) {
    discountPercentage = 15;
    message = `15% OFF - 订单满${formatCurrency(thresholds.high, currencyCode)}`;
  } else if (subtotal >= thresholds.medium) {
    discountPercentage = 10;
    message = `10% OFF - 订单满${formatCurrency(thresholds.medium, currencyCode)}`;
  } else if (subtotal >= thresholds.low) {
    discountPercentage = 5;
    message = `5% OFF - 订单满${formatCurrency(thresholds.low, currencyCode)}`;
  }

  if (discountPercentage > 0) {
    return {
      orderDiscountsAdd: {
        candidates: [
          {
            message,
            targets: [
              {
                orderSubtotal: {
                  excludedCartLineIds: [],
                },
              },
            ],
            value: {
              percentage: {
                value: discountPercentage,
              },
            },
          },
        ],
        selectionStrategy: OrderDiscountSelectionStrategy.First,
      },
    };
  }

  return null;
}

/**
 * 为购物车中的每个商品行创建折扣
 * @param {Object} cart - 购物车对象
 * @returns {Array} 商品折扣操作数组
 */
function createProductDiscounts(cart) {
  const operations = [];

  cart.lines.forEach((line) => {
    const lineSubtotal = parseFloat(line.cost.subtotalAmount.amount);
    const quantity = line.quantity || 1;
    const currencyCode = line.cost.subtotalAmount.currencyCode;
    
    // 根据货币调整商品折扣阈值
    const thresholds = getCurrencyThresholds(currencyCode);

    // 商品折扣策略
    let discountPercentage = 0;
    let message = '';

    // 策略1: 数量折扣
    if (quantity >= 5) {
      discountPercentage = 25;
      message = '25% OFF - 购买5件以上';
    } else if (quantity >= 3) {
      discountPercentage = 15;
      message = '15% OFF - 购买3件以上';
    } else if (quantity >= 2) {
      discountPercentage = 10;
      message = '10% OFF - 购买2件以上';
    }
    // 策略2: 金额折扣
    else if (lineSubtotal >= thresholds.medium) {
      discountPercentage = 20;
      message = `20% OFF - 商品满${formatCurrency(thresholds.medium, currencyCode)}`;
    } else if (lineSubtotal >= thresholds.low) {
      discountPercentage = 15;
      message = `15% OFF - 商品满${formatCurrency(thresholds.low, currencyCode)}`;
    } else if (lineSubtotal >= thresholds.low / 2) {
      discountPercentage = 10;
      message = `10% OFF - 商品满${formatCurrency(thresholds.low / 2, currencyCode)}`;
    }

    if (discountPercentage > 0) {
      operations.push({
        productDiscountsAdd: {
          candidates: [
            {
              message,
              targets: [
                {
                  cartLine: {
                    id: line.id,
                  },
                },
              ],
              value: {
                percentage: {
                  value: discountPercentage,
                },
              },
            },
          ],
          selectionStrategy: ProductDiscountSelectionStrategy.First,
        },
      });
    }
  });

  return operations;
}

/**
 * 根据货币代码获取折扣阈值
 * @param {string} currencyCode - 货币代码
 * @returns {Object} 包含高、中、低阈值的对象
 */
function getCurrencyThresholds(currencyCode) {
  const thresholds = {
    USD: { high: 200, medium: 100, low: 50 },
    CNY: { high: 1400, medium: 700, low: 350 },
    EUR: { high: 180, medium: 90, low: 45 },
    GBP: { high: 160, medium: 80, low: 40 },
    JPY: { high: 30000, medium: 15000, low: 7500 },
    CAD: { high: 270, medium: 135, low: 67 },
    AUD: { high: 300, medium: 150, low: 75 },
    // 默认使用美元阈值
    default: { high: 200, medium: 100, low: 50 }
  };
  
  return thresholds[currencyCode] || thresholds.default;
}

/**
 * 格式化货币显示
 * @param {number} amount - 金额
 * @param {string} currencyCode - 货币代码
 * @returns {string} 格式化后的货币字符串
 */
function formatCurrency(amount, currencyCode) {
  const symbols = {
    USD: '$',
    CNY: '¥',
    EUR: '€',
    GBP: '£',
    JPY: '¥',
    CAD: 'C$',
    AUD: 'A$'
  };
  
  const symbol = symbols[currencyCode] || currencyCode;
  return `${symbol}${amount}`;
}