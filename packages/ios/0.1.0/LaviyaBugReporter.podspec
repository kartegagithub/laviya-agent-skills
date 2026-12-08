# Laviya Bug Reporter iOS SDK 0.1.0 as a binary XCFramework (laviya-agent-skills/packages/ios; no CocoaPods trunk).
# Podfile: pod 'LaviyaBugReporter', :podspec => 'https://raw.githubusercontent.com/kartegagithub/laviya-agent-skills/main/packages/ios/0.1.0/LaviyaBugReporter.podspec'
# Built with Laviya_Mobile_SDK/ios/scripts/build-xcframework.sh.
Pod::Spec.new do |s|
  s.name                = "LaviyaBugReporter"
  s.version             = "0.1.0"
  s.summary             = "Report bugs from iOS apps into Laviya tasks: screenshot, annotations, device and app details."
  s.homepage            = "https://github.com/kartegagithub/laviya-agent-skills/tree/main/packages/ios"
  s.license             = { :type => "Proprietary", :text => "Copyright Kartega. All rights reserved." }
  s.authors             = "Kartega"
  s.platform            = :ios, "15.0"
  s.swift_version       = "5.9"
  s.source              = { :http => "https://raw.githubusercontent.com/kartegagithub/laviya-agent-skills/main/packages/ios/0.1.0/LaviyaBugReporter-0.1.0.xcframework.zip", :sha256 => "8bceb2b0efb9ed77e714a411a4bc5acc99c1cfd171e98dc192f9803ff846cf76" }
  s.vendored_frameworks = "LaviyaBugReporter.xcframework"
  s.frameworks          = "UIKit", "CoreMotion", "Network", "Security", "CryptoKit"
end
