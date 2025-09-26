output "api_gateway_url" {
  value = "${aws_apigatewayv2_api.chat_api.api_endpoint}/chat"
}

output "s3_website_url" {
  value = aws_s3_bucket.website.website_endpoint
}

output "cloudfront_url" {
  value = "https://${aws_cloudfront_distribution.website.domain_name}"
}
