terraform {
  required_providers {
    aws = { source = "hashicorp/aws", version = "~> 6.0" }
  }
  backend "s3" {
    bucket = "tfstate-ejemplo"
    key    = "staging/terraform.tfstate"
    region = "eu-west-1"
  }
}

provider "aws" { region = "eu-west-1" }

module "assets" {
  source = "../../modules/bucket"
  name   = "assets-staging-ejemplo"
}
