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

  const operations = [];

  // 1. 订单级别折扣 - 基于购物车总金额
  if (hasOrderDiscountClass) {
    const orderDiscount = createOrderDiscount(input.cart);
    if (orderDiscount) {
      operations.push(orderDiscount);
    }
  }

  // 2. 商品级别折扣 - 针对特定商品行
  if (hasProductDiscountClass) {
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
  
  // 订单折扣策略
  let discountPercentage = 0;
  let message = '';

  if (subtotal >= 200) {
    discountPercentage = 15;
    message = '15% OFF - 订单满$200';
  } else if (subtotal >= 100) {
    discountPercentage = 10;
    message = '10% OFF - 订单满$100';
  } else if (subtotal >= 50) {
    discountPercentage = 5;
    message = '5% OFF - 订单满$50';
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
 * 创建商品级别折扣
 * @param {Object} cart - 购物车对象
 * @returns {Array} 商品折扣操作数组
 */
function createProductDiscounts(cart) {
  const operations = [];

  cart.lines.forEach((line) => {
    const lineSubtotal = parseFloat(line.cost.subtotalAmount.amount);
    const quantity = line.quantity || 1;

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
    else if (lineSubtotal >= 100) {
      discountPercentage = 20;
      message = '20% OFF - 商品满$100';
    } else if (lineSubtotal >= 50) {
      discountPercentage = 15;
      message = '15% OFF - 商品满$50';
    } else if (lineSubtotal >= 25) {
      discountPercentage = 10;
      message = '10% OFF - 商品满$25';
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
 * 创建固定金额折扣（可选功能）
 * @param {Object} cart - 购物车对象
 * @returns {Array} 固定金额折扣操作数组
 */
function createFixedAmountDiscounts(cart) {
  const operations = [];

  cart.lines.forEach((line) => {
    const lineSubtotal = parseFloat(line.cost.subtotalAmount.amount);
    
    // 固定金额折扣策略
    let fixedAmount = 0;
    let message = '';

    if (lineSubtotal >= 100) {
      fixedAmount = 20;
      message = '$20 OFF - 商品满$100';
    } else if (lineSubtotal >= 50) {
      fixedAmount = 10;
      message = '$10 OFF - 商品满$50';
    }

    if (fixedAmount > 0) {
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
                fixedAmount: {
                  amount: fixedAmount,
                  appliesToEachItem: false,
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