CREATE TABLE IF NOT EXISTS `admins` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `items` (
	`id` text PRIMARY KEY NOT NULL,
	`sale_id` text NOT NULL,
	`product_id` text NOT NULL,
	`name` text NOT NULL,
	`qty` integer NOT NULL,
	`price` integer NOT NULL,
	`cost` integer NOT NULL,
	FOREIGN KEY (`sale_id`) REFERENCES `sales`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `movements` (
	`id` text PRIMARY KEY NOT NULL,
	`created` text NOT NULL,
	`kind` text NOT NULL,
	`amount` integer NOT NULL,
	`payment` text NOT NULL,
	`description` text NOT NULL,
	`sale_id` text,
	`session_id` text,
	`actor` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `products` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`category` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`price` integer NOT NULL,
	`cost` integer DEFAULT 0 NOT NULL,
	`stock` integer DEFAULT 0 NOT NULL,
	`image` text DEFAULT '' NOT NULL,
	`active` integer DEFAULT 1 NOT NULL,
	`created` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `sales` (
	`id` text PRIMARY KEY NOT NULL,
	`created` text NOT NULL,
	`customer` text DEFAULT '' NOT NULL,
	`payment` text NOT NULL,
	`total` integer NOT NULL,
	`cost` integer NOT NULL,
	`status` text DEFAULT 'confirmed' NOT NULL,
	`session_id` text,
	`note` text DEFAULT '' NOT NULL,
	`actor` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`opened` text NOT NULL,
	`closed` text,
	`opening` integer NOT NULL,
	`counted` integer,
	`expected` integer,
	`note` text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `stock_events` (
	`id` text PRIMARY KEY NOT NULL,
	`created` text NOT NULL,
	`product_id` text NOT NULL,
	`delta` integer NOT NULL,
	`reason` text NOT NULL,
	`actor` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS one_open_session ON sessions((1)) WHERE closed IS NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS one_refund_per_sale ON movements(sale_id) WHERE kind='refund';

