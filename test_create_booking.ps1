# Test Booking Creation
$BaseUrl = "http://localhost:5000/api"

Write-Host "Testing Booking Creation..." -ForegroundColor Green

# First, login to get token
$loginData = @{
    email = "admin@skino.com"
    password = "admin123"
} | ConvertTo-Json

try {
    $response = Invoke-WebRequest -Uri "$BaseUrl/auth/login" -Method POST -Body $loginData -ContentType "application/json"
    $result = $response.Content | ConvertFrom-Json
    $AuthToken = $result.token
    Write-Host "SUCCESS Login successful, token received" -ForegroundColor Green
} catch {
    Write-Host "FAILED Login: $($_.Exception.Message)" -ForegroundColor Red
    exit
}

# Get available data for booking creation
Write-Host "`nFetching data for booking creation..." -ForegroundColor Yellow

try {
    $headers = @{
        "Authorization" = "Bearer $AuthToken"
        "Content-Type" = "application/json"
    }
    
    # Get users
    $usersResponse = Invoke-WebRequest -Uri "$BaseUrl/admin/users" -Method GET -Headers $headers
    $users = $usersResponse.Content | ConvertFrom-Json
    Write-Host "Found $($users.Count) users" -ForegroundColor Gray
    
    # Get availability
    $availabilityResponse = Invoke-WebRequest -Uri "$BaseUrl/admin/availability" -Method GET -Headers $headers
    $availability = $availabilityResponse.Content | ConvertFrom-Json
    Write-Host "Found $($availability.Count) availability slots" -ForegroundColor Gray
    
    # Get instructors
    $instructorsResponse = Invoke-WebRequest -Uri "$BaseUrl/admin/instructors" -Method GET -Headers $headers
    $instructors = $instructorsResponse.Content | ConvertFrom-Json
    Write-Host "Found $($instructors.Count) instructors" -ForegroundColor Gray
    
    if ($users.Count -gt 0 -and $availability.Count -gt 0 -and $instructors.Count -gt 0) {
        # Create a test booking
        $testBooking = @{
            userId = $users[0].id
            instructorId = $instructors[0].id
            availabilityId = $availability[0].id
            boatType = "kid"
            lessonType = "single"
            price = 40.00
            notes = "Test booking created by admin"
        } | ConvertTo-Json
        
        Write-Host "`nCreating test booking..." -ForegroundColor Yellow
        Write-Host "Booking data: $testBooking" -ForegroundColor Gray
        
        $createResponse = Invoke-WebRequest -Uri "$BaseUrl/admin/bookings" -Method POST -Body $testBooking -Headers $headers
        Write-Host "SUCCESS Booking created: $($createResponse.StatusCode)" -ForegroundColor Green
        Write-Host "Response: $($createResponse.Content)" -ForegroundColor Gray
        
        # Verify the booking was created
        Write-Host "`nVerifying booking was created..." -ForegroundColor Yellow
        $bookingsResponse = Invoke-WebRequest -Uri "$BaseUrl/admin/bookings" -Method GET -Headers $headers
        $bookings = $bookingsResponse.Content | ConvertFrom-Json
        Write-Host "SUCCESS Found $($bookings.Count) bookings" -ForegroundColor Green
        
    } else {
        Write-Host "FAILED Not enough data to create booking" -ForegroundColor Red
        Write-Host "Users: $($users.Count), Availability: $($availability.Count), Instructors: $($instructors.Count)" -ForegroundColor Red
    }
    
} catch {
    Write-Host "FAILED: $($_.Exception.Message)" -ForegroundColor Red
    if ($_.Exception.Response) {
        $errorContent = $_.Exception.Response.GetResponseStream()
        $reader = New-Object System.IO.StreamReader($errorContent)
        $errorBody = $reader.ReadToEnd()
        Write-Host "Error details: $errorBody" -ForegroundColor Red
    }
}

Write-Host "`nTest completed!" -ForegroundColor Green
