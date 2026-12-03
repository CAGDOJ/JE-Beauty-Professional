CREATE TABLE IF NOT EXISTS `guards` (
	`id` text PRIMARY KEY NOT NULL,
	`valid` integer NOT NULL,
	CONSTRAINT "valid_guard" CHECK("guards"."valid"=1)
);
