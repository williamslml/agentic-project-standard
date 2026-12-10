ENV ?= staging
DIR := envs/$(ENV)

-include .env
export

.PHONY: install lint format build

install:
	terraform -chdir=$(DIR) init

lint:
	terraform fmt -check -recursive
	terraform -chdir=$(DIR) validate

format:
	terraform fmt -recursive

build:
	terraform -chdir=$(DIR) plan -out=tfplan
