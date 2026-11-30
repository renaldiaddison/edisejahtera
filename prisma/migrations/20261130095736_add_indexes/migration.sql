-- CreateIndex
CREATE INDEX `customer_branches_customer_id_created_at_idx` ON `customer_branches`(`customer_id`, `created_at`);

-- CreateIndex
CREATE INDEX `customers_created_at_idx` ON `customers`(`created_at`);

-- CreateIndex
CREATE INDEX `invoices_date_idx` ON `invoices`(`date`);

-- CreateIndex
CREATE INDEX `invoices_created_at_idx` ON `invoices`(`created_at`);

-- CreateIndex
CREATE INDEX `item_stock_transactions_item_id_type_created_at_idx` ON `item_stock_transactions`(`item_id`, `type`, `created_at`);

-- CreateIndex
CREATE INDEX `item_stock_transactions_item_id_created_at_idx` ON `item_stock_transactions`(`item_id`, `created_at`);

-- CreateIndex
CREATE INDEX `item_stock_transactions_invoice_id_item_id_idx` ON `item_stock_transactions`(`invoice_id`, `item_id`);

-- CreateIndex
CREATE INDEX `items_name_idx` ON `items`(`name`);

-- CreateIndex
CREATE INDEX `items_sell_price_idx` ON `items`(`sell_price`);

-- CreateIndex
CREATE INDEX `items_buy_price_idx` ON `items`(`buy_price`);

-- CreateIndex
CREATE INDEX `items_stock_quantity_idx` ON `items`(`stock_quantity`);

-- CreateIndex
CREATE INDEX `items_created_at_idx` ON `items`(`created_at`);

-- RenameIndex
ALTER TABLE `invoice_details` RENAME INDEX `invoice_details_item_id_fkey` TO `invoice_details_item_id_idx`;

-- RenameIndex
ALTER TABLE `invoices` RENAME INDEX `invoices_customer_id_fkey` TO `invoices_customer_id_idx`;
