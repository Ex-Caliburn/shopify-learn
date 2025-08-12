# app/routes/app._index.jsx 页面逻辑与 GraphQL 用法说明

## 页面功能概述

该页面为 Shopify 应用的首页 Demo，主要演示如何通过 GraphQL 创建商品并更新商品变体，包含前后端完整流程。

## 1. 页面主要逻辑梳理

### 1.1 认证

- 在 loader 和 action 方法中，均通过 `authenticate.admin(request)` 校验用户的 Shopify 管理员权限，确保接口安全。

### 1.2 商品生成流程

- 用户点击“Generate a product”按钮后，触发 fetcher 的 POST 请求，调用 action 方法。
- action 方法主要流程如下：
  1. 随机生成一个颜色名（Red/Orange/Yellow/Green）。
  2. 通过 `admin.graphql` 调用 Shopify 的 `productCreate` mutation 创建一个新商品，商品名为“{颜色} Snowboard”。
  3. 解析返回的商品信息，获取第一个变体的 id。
  4. 再次通过 `admin.graphql` 调用 `productVariantsBulkUpdate` mutation，将该变体的价格更新为 100.00。
  5. 返回商品和变体的详细信息，供前端展示。

### 1.3 前端展示

- 页面顶部有标题栏和按钮，点击按钮生成商品。
- 生成后，展示商品和变体的 JSON 数据，并提供跳转到 Shopify 后台查看商品的链接。
- 右侧卡片区展示了项目技术栈和下一步建议。

### 1.4 主要依赖

- 使用 Shopify Polaris 组件库进行页面布局和样式。
- 使用 Remix 的 useFetcher 进行表单和数据交互。
- 使用 App Bridge 进行应用内通知（toast）。

---

## 2. GraphQL 用法说明

### 2.1 基本调用方式

```js
const response = await admin.graphql(
  `#graphql
    mutation yourMutation($input: InputType!) {
      yourMutation(input: $input) {
        // fields
      }
    }
  `,
  {
    variables: {
      input: { /* 你的参数 */ },
    },
  }
);
const responseJson = await response.json();
```

- 第一个参数为 GraphQL 查询/变更语句（字符串）。
- 第二个参数为可选配置对象，通常用于传递 variables。

### 2.2 变量传递

GraphQL 语句中定义变量（如 $product），实际调用时通过 variables 字段传递：

```js
const response = await admin.graphql(
  `#graphql
    mutation populateProduct($product: ProductCreateInput!) {
      productCreate(product: $product) {
        product {
          id
        }
      }
    }
  `,
  {
    variables: {
      product: {
        title: "My Product",
      },
    },
  }
);
```

### 2.3 解析返回结果

admin.graphql 返回 Response 对象，需要通过 .json() 方法解析：

```js
const responseJson = await response.json();
const product = responseJson.data.productCreate.product;
```

### 2.4 多次调用

可以多次调用 admin.graphql，例如先创建商品，再更新变体：

```js
// 创建商品
const createResponse = await admin.graphql(...);
const productId = createResponseJson.data.productCreate.product.id;

// 更新变体
const updateResponse = await admin.graphql(..., {
  variables: { productId, ... }
});
```

### 2.5 返回数据结构

返回数据为标准 GraphQL 格式：

```json
{
  "data": { ... },
  "errors": [ ... ]
}
```

---

## 3. 代码片段示例

### 创建商品并更新变体

```js
// 创建商品
const response = await admin.graphql(
  `#graphql
    mutation populateProduct($product: ProductCreateInput!) {
      productCreate(product: $product) {
        product {
          id
          title
          handle
          status
          variants(first: 10) {
            edges {
              node {
                id
                price
                barcode
                createdAt
              }
            }
          }
        }
      }
    }`,
  {
    variables: {
      product: {
        title: `${color} Snowboard`,
      },
    },
  }
);
const responseJson = await response.json();
const product = responseJson.data.productCreate.product;
const variantId = product.variants.edges[0].node.id;

// 更新变体
const variantResponse = await admin.graphql(
  `#graphql
    mutation shopifyRemixTemplateUpdateVariant($productId: ID!, $variants: [ProductVariantsBulkInput!]!) {
      productVariantsBulkUpdate(productId: $productId, variants: $variants) {
        productVariants {
          id
          price
          barcode
          createdAt
        }
      }
    }`,
  {
    variables: {
      productId: product.id,
      variants: [{ id: variantId, price: "100.00" }],
    },
  }
);
const variantResponseJson = await variantResponse.json();
```

---

## 4. 总结

- 本页面演示了如何通过 Shopify Admin GraphQL API 创建商品并批量更新变体。
- 主要用法是通过 admin.graphql 方法发送 GraphQL 请求，传递变量，并解析返回结果。
- 前端通过 Remix 和 Polaris 组件库进行交互和展示。

如需更详细的接口用法或页面扩展，可进一步补充需求。
