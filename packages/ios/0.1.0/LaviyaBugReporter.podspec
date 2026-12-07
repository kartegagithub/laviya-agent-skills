# Laviya Bug Reporter iOS SDK 0.1.0, delivered from laviya-agent-skills/packages/ios (source zip, no CocoaPods trunk).
# Podfile: pod 'LaviyaBugReporter', :podspec => 'https://raw.githubusercontent.com/kartegagithub/laviya-agent-skills/main/packages/ios/0.1.0/LaviyaBugReporter.podspec'
Pod::Spec.new do |s|
  s.name          = "LaviyaBugReporter"
  s.version       = "0.1.0"
  s.summary       = "Report bugs from iOS apps into Laviya tasks: screenshot, annotations, device and app details."
  s.homepage      = "https://github.com/kartegagithub/laviya-agent-skills/tree/main/packages/ios"
  s.license       = { :type => "Proprietary", :text => "Copyright Kartega. All rights reserved." }
  s.authors       = "Kartega"
  s.platform      = :ios, "15.0"
  s.swift_version = "5.9"
  s.source        = {
    :http   => "https://raw.githubusercontent.com/kartegagithub/laviya-agent-skills/main/packages/ios/0.1.0/LaviyaBugReporter-0.1.0.zip",
    :sha256 => "c8d5c7c7dacdf55b5e8b406e4d2409277d832f9fbafbcbdf079af2dfb3a06c56"
  }
  s.source_files  = "ios/Sources/LaviyaBugReporter/**/*.swift"
  s.resource_bundles = { "LaviyaBugReporter" => ["ios/Sources/LaviyaBugReporter/Resources/*.lproj"] }
  s.frameworks    = "UIKit", "CoreMotion", "Network", "Security", "CryptoKit"
end
